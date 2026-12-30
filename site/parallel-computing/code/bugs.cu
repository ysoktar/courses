// Three classic kernel bugs next to their repairs. Compile with -g -lineinfo and run under compute-sanitizer:
//   compute-sanitizer --tool memcheck  ./bugs     (out-of-bounds access)
//   compute-sanitizer --tool racecheck ./bugs     (shared memory race)
//   compute-sanitizer --tool initcheck ./bugs     (uninitialised device memory)
// By default only the repaired kernels run; pass -DBROKEN to the compiler to run the broken ones too.
#include <cstdio>
#include <cstdlib>

#define BLOCK 64

// Bug 1: the last thread reads in[n], one past the end.
__global__ void diffBroken(const int* in, int* out, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        out[i] = in[i + 1] - in[i];
    }
}
__global__ void diffFixed(const int* in, int* out, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n - 1) {
        out[i] = in[i + 1] - in[i];
    }
}

// Bug 2: a thread may read s[...] before its neighbour has written it.
__global__ void reverseBroken(const int* in, int* out) {
    __shared__ int s[BLOCK];
    int t = threadIdx.x;
    int start = blockIdx.x * blockDim.x;
    s[t] = in[start + t];
    out[start + t] = s[blockDim.x - 1 - t];
}
__global__ void reverseFixed(const int* in, int* out) {
    __shared__ int s[BLOCK];
    int t = threadIdx.x;
    int start = blockIdx.x * blockDim.x;
    s[t] = in[start + t];
    __syncthreads();                                 // everyone has written before anyone reads
    out[start + t] = s[blockDim.x - 1 - t];
}

// Bug 3 is on the host: cudaMalloc does not clear memory, so the counter starts with garbage without cudaMemset.
__global__ void countEven(const int* in, int* count, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n && in[i] % 2 == 0) {
        atomicAdd(count, 1);
    }
}

int main() {
    // Sizes that reveal bugs: 1 warp, 2 warps, less than a block, 2 blocks, a size that is not a multiple of the block
    const int sizes[] = {32, 64, 50, 128, 200};
    for (int n : sizes) {
        int blocks = (n + BLOCK - 1) / BLOCK;
        int room = blocks * BLOCK;
        int* h = (int*)malloc(room * sizeof(int));
        int* r = (int*)malloc(room * sizeof(int));
        for (int i = 0; i < room; i++) {
            h[i] = i * i;
        }
        int *in, *out, *count;
        cudaMalloc((void**)&in, room * sizeof(int));
        cudaMalloc((void**)&out, room * sizeof(int));
        cudaMalloc((void**)&count, sizeof(int));
        cudaMemcpy(in, h, room * sizeof(int), cudaMemcpyHostToDevice);
        dim3 grid(blocks);
        dim3 block(BLOCK);
#ifdef BROKEN
        diffBroken<<<grid, block>>>(in, out, room);
        reverseBroken<<<grid, block>>>(in, out);
        countEven<<<grid, block>>>(in, count, n);
#endif
        diffFixed<<<grid, block>>>(in, out, n);
        cudaMemcpy(r, out, n * sizeof(int), cudaMemcpyDeviceToHost);
        int wrong = 0;
        for (int i = 0; i < n - 1; i++) {
            wrong += (r[i] != 2 * i + 1);
        }
        reverseFixed<<<grid, block>>>(in, out);
        cudaMemcpy(r, out, room * sizeof(int), cudaMemcpyDeviceToHost);
        for (int i = 0; i < room; i++) {
            int partner = i / BLOCK * BLOCK + BLOCK - 1 - i % BLOCK;
            wrong += (r[i] != partner * partner);
        }
        int c;
        cudaMemset(count, 0, sizeof(int));
        countEven<<<grid, block>>>(in, count, n);
        cudaMemcpy(&c, count, sizeof(int), cudaMemcpyDeviceToHost);
        wrong += (c != (n + 1) / 2);
        printf("n = %3d: wrong results %d (%s)\n", n, wrong, cudaGetErrorString(cudaGetLastError()));
        cudaFree(in);
        cudaFree(out);
        cudaFree(count);
        free(h);
        free(r);
    }
}
