// Prefix sum (scan): the block-wide scan in shared memory, the same scan with warp shuffles, and the global scan of an
// array of any length: scan every block, scan the block totals, add to each block the total of the blocks before it.
#include <cstdio>
#include <cstdlib>

#define BLOCK 256          // threads per block = elements per block
#define FULL 0xffffffffu

// Inclusive scan of one block-sized piece in shared memory. log2(BLOCK) steps, two barriers per step.
__global__ void blockScanShared(const int* in, int* out) {
    __shared__ int s[BLOCK];
    int t = threadIdx.x;
    int i = blockIdx.x * blockDim.x + t;
    s[t] = in[i];
    __syncthreads();
    for (int d = 1; d < blockDim.x; d *= 2) {
        int left = (t >= d) ? s[t - d] : 0;   // read the OLD value of the neighbour
        __syncthreads();                      // everyone has read
        s[t] += left;
        __syncthreads();                      // everyone has written
    }
    out[i] = s[t];
}

// Inclusive scan of the 32 lanes of a warp; no shared memory.
__device__ int warpScan(int v) {
    int lane = threadIdx.x % 32;
    for (int d = 1; d < 32; d *= 2) {
        int left = __shfl_up_sync(FULL, v, d);
        if (lane >= d) {                      // lanes below d got their own value back: ignore it
            v += left;
        }
    }
    return v;
}

// First kernel of the global scan: inclusive scan inside each block, block total to total[b].
__global__ void localScan(const int* in, int* out, int* total, int n) {
    __shared__ int warpSum[32];
    int t = threadIdx.x;
    int i = blockIdx.x * blockDim.x + t;
    int lane = t % 32;
    int warp = t / 32;
    int v = warpScan(i < n ? in[i] : 0);      // 1. scan inside every warp
    if (lane == 31) {
        warpSum[warp] = v;                    // the last lane holds its warp's total
    }
    __syncthreads();
    if (warp == 0) {                          // 2. warp 0 scans the warp totals
        int w = warpScan(lane < blockDim.x / 32 ? warpSum[lane] : 0);
        __syncwarp();                         // all lanes have read warpSum before it is overwritten
        warpSum[lane] = w;
    }
    __syncthreads();
    if (warp > 0) {
        v += warpSum[warp - 1];               // 3. add the total of the warps before mine
    }
    if (i < n) {
        out[i] = v;
    }
    if (t == blockDim.x - 1) {
        total[blockIdx.x] = v;
    }
}

// Third step: before[b] = sum of all blocks before block b.
__global__ void addBefore(int* out, const int* before, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        out[i] += before[blockIdx.x];
    }
}

void globalScan(const int* d_in, int* d_out, int n) {
    int blocks = (n + BLOCK - 1) / BLOCK;
    dim3 grid(blocks);                        // gridDim  = (ceil(n / 256), 1, 1)
    dim3 block(BLOCK);                        // blockDim = (256, 1, 1)
    int* d_total;
    cudaMalloc((void**)&d_total, blocks * sizeof(int));
    localScan<<<grid, block>>>(d_in, d_out, d_total, n);
    // The totals are few: an exclusive scan on the host is enough here.
    int* h = (int*)malloc(blocks * sizeof(int));
    cudaMemcpy(h, d_total, blocks * sizeof(int), cudaMemcpyDeviceToHost);
    int sum = 0;
    for (int b = 0; b < blocks; b++) {
        int x = h[b];
        h[b] = sum;                           // exclusive: the sum before block b
        sum += x;
    }
    cudaMemcpy(d_total, h, blocks * sizeof(int), cudaMemcpyHostToDevice);
    addBefore<<<grid, block>>>(d_out, d_total, n);
    free(h);
    cudaFree(d_total);
}

int main() {
    const int n = 100000;
    int* h_in = (int*)malloc(n * sizeof(int));
    int* h_out = (int*)malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) {
        h_in[i] = (i * 7 + 3) % 10;
    }
    int *d_in;
    int *d_out;
    cudaMalloc((void**)&d_in, n * sizeof(int));
    cudaMalloc((void**)&d_out, n * sizeof(int));
    cudaMemcpy(d_in, h_in, n * sizeof(int), cudaMemcpyHostToDevice);

    dim3 oneGrid(1);
    dim3 block(BLOCK);
    blockScanShared<<<oneGrid, block>>>(d_in, d_out);
    cudaMemcpy(h_out, d_out, BLOCK * sizeof(int), cudaMemcpyDeviceToHost);
    printf("block scan : first 8 =");
    for (int i = 0; i < 8; i++) {
        printf(" %d", h_out[i]);
    }
    printf(", last = %d\n", h_out[BLOCK - 1]);

    globalScan(d_in, d_out, n);
    cudaMemcpy(h_out, d_out, n * sizeof(int), cudaMemcpyDeviceToHost);
    int sum = 0;
    int wrong = 0;
    for (int i = 0; i < n; i++) {
        sum += h_in[i];
        wrong += (h_out[i] != sum);
    }
    printf("global scan: %d elements, last = %d, wrong = %d\n", n, h_out[n - 1], wrong);
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(d_in);
    cudaFree(d_out);
    free(h_in);
    free(h_out);
}
