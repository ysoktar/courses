// Two sorts that suit a GPU: an LSD radix sort of one block (one bit per pass, each pass is a scan) and a bitonic sort
// of a whole array (a fixed network of compare-exchange steps, one kernel launch per step).
#include <cstdio>
#include <cstdlib>

#define BLOCK 256
#define FULL 0xffffffffu

// Exclusive scan over the block: how many ones stand before me. *total gets the number of ones in the block.
__device__ int onesBefore(int bit, int* s, int* total) {
    int t = threadIdx.x;
    s[t] = bit;
    __syncthreads();
    for (int d = 1; d < BLOCK; d *= 2) {
        int left = (t >= d) ? s[t - d] : 0;
        __syncthreads();
        s[t] += left;
        __syncthreads();
    }
    *total = s[BLOCK - 1];
    return s[t] - bit;
}

// Sorts BLOCK keys; one block. Every pass moves keys with bit 0 to the front and keeps the order inside both groups.
__global__ void radixSortBlock(unsigned* data, int bits) {
    __shared__ unsigned key[BLOCK];
    __shared__ int s[BLOCK];
    int t = threadIdx.x;
    key[t] = data[t];
    __syncthreads();
    for (int b = 0; b < bits; b++) {
        unsigned k = key[t];
        int bit = (k >> b) & 1;
        int ones;
        int before = onesBefore(bit, s, &ones);
        int zeros = BLOCK - ones;
        int pos = bit ? zeros + before : t - before;    // zeros before me = t - (ones before me)
        __syncthreads();                                // everyone has read its key
        key[pos] = k;
        __syncthreads();
    }
    data[t] = key[t];
}

// One step of the bitonic network: pairs at distance `dist` inside sequences of length `seq`.
__global__ void bitonicStep(unsigned* a, int n, int seq, int dist) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int j = i ^ dist;                                   // my partner
    if (i < j && j < n) {                               // the smaller index does the work for the pair
        bool up = (i & seq) == 0;                       // direction of this sequence
        unsigned x = a[i];
        unsigned y = a[j];
        if ((x > y) == up) {
            a[i] = y;
            a[j] = x;
        }
    }
}

void bitonicSort(unsigned* a, int n) {                  // n must be a power of two
    dim3 grid((n + BLOCK - 1) / BLOCK);
    dim3 block(BLOCK);
    for (int seq = 2; seq <= n; seq *= 2) {
        for (int dist = seq / 2; dist > 0; dist /= 2) {
            bitonicStep<<<grid, block>>>(a, n, seq, dist);
        }
    }
}

int main() {
    const int n = 1 << 14;
    unsigned* h = (unsigned*)malloc(n * sizeof(unsigned));
    for (int i = 0; i < n; i++) {
        h[i] = (i * 40503u + 977u) % 65536u;
    }
    unsigned* d;
    cudaMalloc((void**)&d, n * sizeof(unsigned));

    cudaMemcpy(d, h, BLOCK * sizeof(unsigned), cudaMemcpyHostToDevice);
    dim3 oneGrid(1);
    dim3 block(BLOCK);
    radixSortBlock<<<oneGrid, block>>>(d, 16);          // keys are below 2^16: 16 passes are enough
    unsigned r[BLOCK];
    cudaMemcpy(r, d, BLOCK * sizeof(unsigned), cudaMemcpyDeviceToHost);
    int bad = 0;
    for (int i = 1; i < BLOCK; i++) {
        bad += (r[i - 1] > r[i]);
    }
    printf("radix sort of one block : %d keys, 16 passes, out of order %d, first %u, last %u\n", BLOCK, bad, r[0], r[BLOCK - 1]);

    cudaMemcpy(d, h, n * sizeof(unsigned), cudaMemcpyHostToDevice);
    bitonicSort(d, n);
    cudaMemcpy(h, d, n * sizeof(unsigned), cudaMemcpyDeviceToHost);
    bad = 0;
    for (int i = 1; i < n; i++) {
        bad += (h[i - 1] > h[i]);
    }
    printf("bitonic sort of an array: %d keys, 14*15/2 = 105 steps, out of order %d\n", n, bad);
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(d);
    free(h);
}
