// Stream compaction: keep only the elements that satisfy a condition. The order-preserving version (flag, scan, scatter)
// and the short version that reserves places with one atomicAdd per warp and loses the order.
#include <cstdio>
#include <cstdlib>

#define BLOCK 256
#define FULL 0xffffffffu

__device__ bool keep(int x) {
    return x % 3 == 0;
}

// 1. flag: 1 = keep, 0 = drop
__global__ void flagKernel(const int* in, int* flag, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        flag[i] = keep(in[i]) ? 1 : 0;
    }
}

// 3. scatter: pos[i] = how many kept elements stand before i (exclusive scan of the flags)
__global__ void scatterKernel(const int* in, const int* flag, const int* pos, int* out, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n && flag[i]) {
        out[pos[i]] = in[i];
    }
}

// Unordered version: one atomicAdd per warp reserves room for all kept elements of the warp.
__global__ void appendKernel(const int* in, int* out, int* count, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int lane = threadIdx.x % 32;
    bool mine = i < n && keep(in[i]);
    unsigned bits = __ballot_sync(FULL, mine);            // bit k = 1: lane k keeps its element
    int base = 0;
    if (lane == 0) {
        base = atomicAdd(count, __popc(bits));            // reserve popc(bits) places at once
    }
    base = __shfl_sync(FULL, base, 0);                    // everyone learns the start of the reserved piece
    if (mine) {
        out[base + __popc(bits & ((1u << lane) - 1))] = in[i];   // kept lanes below me
    }
}

int main() {
    const int n = 10000;
    int* h_in = (int*)malloc(n * sizeof(int));
    int* h = (int*)malloc(n * sizeof(int));
    int want = 0;
    for (int i = 0; i < n; i++) {
        h_in[i] = (i * 37 + 11) % 1000;
        want += (h_in[i] % 3 == 0);
    }
    int *in, *flag, *pos, *out, *count;
    cudaMalloc((void**)&in, n * sizeof(int));
    cudaMalloc((void**)&flag, n * sizeof(int));
    cudaMalloc((void**)&pos, n * sizeof(int));
    cudaMalloc((void**)&out, n * sizeof(int));
    cudaMalloc((void**)&count, sizeof(int));
    cudaMemcpy(in, h_in, n * sizeof(int), cudaMemcpyHostToDevice);
    dim3 grid((n + BLOCK - 1) / BLOCK);   // gridDim  = (40, 1, 1)
    dim3 block(BLOCK);                    // blockDim = (256, 1, 1)

    flagKernel<<<grid, block>>>(in, flag, n);
    // 2. exclusive scan of the flags; done on the host to keep this program short (GPU version: scan.cu)
    cudaMemcpy(h, flag, n * sizeof(int), cudaMemcpyDeviceToHost);
    int sum = 0;
    for (int i = 0; i < n; i++) {
        int f = h[i];
        h[i] = sum;
        sum += f;
    }
    cudaMemcpy(pos, h, n * sizeof(int), cudaMemcpyHostToDevice);
    scatterKernel<<<grid, block>>>(in, flag, pos, out, n);
    cudaMemcpy(h, out, sum * sizeof(int), cudaMemcpyDeviceToHost);
    int k = 0;
    int wrong = 0;
    for (int i = 0; i < n; i++) {
        if (h_in[i] % 3 == 0) {
            wrong += (h[k] != h_in[i]);
            k++;
        }
    }
    printf("flag + scan + scatter: kept %d (expected %d), order errors %d\n", sum, want, wrong);

    int c = 0;
    cudaMemset(count, 0, sizeof(int));
    appendKernel<<<grid, block>>>(in, out, count, n);
    cudaMemcpy(&c, count, sizeof(int), cudaMemcpyDeviceToHost);
    cudaMemcpy(h, out, c * sizeof(int), cudaMemcpyDeviceToHost);
    int bad = 0;
    for (int i = 0; i < c; i++) {
        bad += (h[i] % 3 != 0);
    }
    printf("append with atomicAdd: kept %d (expected %d), unwanted elements %d, order not kept\n", c, want, bad);
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(in);
    cudaFree(flag);
    cudaFree(pos);
    cudaFree(out);
    cudaFree(count);
    free(h_in);
    free(h);
}
