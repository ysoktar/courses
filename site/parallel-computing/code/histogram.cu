// Histogram three ways: the racy version (wrong), atomics on global memory, and a private histogram per block in shared
// memory that is merged at the end.
#include <cstdio>
#include <cstdlib>

#define BLOCK 256
#define BINS 64

// WRONG: hist[...]++ is read, add, write; two threads can read the same old value and one increment is lost.
__global__ void histRacy(const unsigned char* data, unsigned* hist, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        hist[data[i] % BINS]++;
    }
}

// Correct, but every element makes one atomic operation on global memory.
__global__ void histGlobal(const unsigned char* data, unsigned* hist, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        atomicAdd(&hist[data[i] % BINS], 1u);
    }
}

// Every block counts in its own shared histogram and adds it to the global one only at the end.
__global__ void histShared(const unsigned char* data, unsigned* hist, int n) {
    __shared__ unsigned local[BINS];
    int t = threadIdx.x;
    if (t < BINS) {
        local[t] = 0;                                   // shared memory does not start at zero
    }
    __syncthreads();
    int i = blockIdx.x * blockDim.x + t;
    for (; i < n; i += gridDim.x * blockDim.x) {        // grid-stride loop: a fixed number of blocks, any n
        atomicAdd(&local[data[i] % BINS], 1u);
    }
    __syncthreads();
    if (t < BINS) {
        atomicAdd(&hist[t], local[t]);                  // BINS global atomics per block
    }
}

int main() {
    const int n = 1 << 18;
    unsigned char* h_data = (unsigned char*)malloc(n);
    unsigned want[BINS] = {0};
    unsigned x = 12345;
    for (int i = 0; i < n; i++) {
        x = x * 1664525u + 1013904223u;                 // a simple linear congruential generator
        h_data[i] = (unsigned char)(x >> 24);
        want[h_data[i] % BINS]++;
    }
    unsigned char* data;
    unsigned* hist;
    cudaMalloc((void**)&data, n);
    cudaMalloc((void**)&hist, BINS * sizeof(unsigned));
    cudaMemcpy(data, h_data, n, cudaMemcpyHostToDevice);
    dim3 grid((n + BLOCK - 1) / BLOCK);                 // one thread per element: 1024 blocks
    dim3 fewBlocks(128);                                // grid-stride version: 128 blocks, 8 elements per thread
    dim3 block(BLOCK);
    const char* names[] = {"racy hist[b]++", "global atomics", "shared + merge"};
    for (int k = 0; k < 3; k++) {
        cudaMemset(hist, 0, BINS * sizeof(unsigned));
        if (k == 0) {
            histRacy<<<grid, block>>>(data, hist, n);
        }
        if (k == 1) {
            histGlobal<<<grid, block>>>(data, hist, n);
        }
        if (k == 2) {
            histShared<<<fewBlocks, block>>>(data, hist, n);
        }
        unsigned h[BINS];
        cudaMemcpy(h, hist, BINS * sizeof(unsigned), cudaMemcpyDeviceToHost);
        unsigned sum = 0;
        int wrong = 0;
        for (int b = 0; b < BINS; b++) {
            sum += h[b];
            wrong += (h[b] != want[b]);
        }
        printf("%-16s counted %7u of %d, wrong bins %d\n", names[k], sum, n, wrong);
    }
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(data);
    cudaFree(hist);
    free(h_data);
}
