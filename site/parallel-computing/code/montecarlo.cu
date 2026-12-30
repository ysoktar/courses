// Monte Carlo estimate of pi. Every thread produces its own random numbers from (seed, thread number, counter), so no
// state is shared and the result does not depend on the order in which the blocks run.
#include <cstdio>
#include <cmath>

#define BLOCK 256

// Counter-based generator: mixes a 64-bit input into 32 random-looking bits (the SplitMix64 mixing steps).
__device__ unsigned randomBits(unsigned long long stream, unsigned long long counter) {
    unsigned long long z = (stream << 32) + counter;
    z = (z + 0x9E3779B97F4A7C15ull);
    z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ull;
    z = (z ^ (z >> 27)) * 0x94D049BB133111EBull;
    return (unsigned)((z ^ (z >> 31)) >> 32);
}

__device__ float uniform01(unsigned bits) {
    return (bits >> 8) * (1.0f / 16777216.0f);           // 24 bits fit a float exactly: 0 <= u < 1
}

__global__ void countInside(unsigned long long* total, int perThread) {
    __shared__ unsigned blockHits;
    if (threadIdx.x == 0) {
        blockHits = 0;
    }
    __syncthreads();
    unsigned long long me = blockIdx.x * blockDim.x + threadIdx.x;   // my own stream
    unsigned hits = 0;                                               // counts, not floats: exact
    for (int k = 0; k < perThread; k++) {
        float x = uniform01(randomBits(me, 2ull * k));
        float y = uniform01(randomBits(me, 2ull * k + 1));
        hits += (x * x + y * y < 1.0f);
    }
    atomicAdd(&blockHits, hits);                         // one shared atomic per thread
    __syncthreads();
    if (threadIdx.x == 0) {
        atomicAdd(total, (unsigned long long)blockHits); // one global atomic per block
    }
}

int main() {
    unsigned long long* d;
    cudaMalloc((void**)&d, sizeof(unsigned long long));
    dim3 grid(64);                                       // 64 x 256 = 16384 threads
    dim3 block(BLOCK);
    for (int perThread = 1; perThread <= 256; perThread *= 16) {
        unsigned long long hits;
        cudaMemset(d, 0, sizeof(unsigned long long));
        countInside<<<grid, block>>>(d, perThread);
        cudaMemcpy(&hits, d, sizeof hits, cudaMemcpyDeviceToHost);
        double n = 64.0 * BLOCK * perThread;
        double p = hits / n;
        printf("n = %9.0f  pi = %.5f  error = %+.5f  standard error = %.5f\n",
               n, 4 * p, 4 * p - M_PI, 4 * sqrt(p * (1 - p) / n));
    }
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(d);
}
