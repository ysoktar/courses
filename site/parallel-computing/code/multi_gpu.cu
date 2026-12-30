// One array on all GPUs of the machine: every GPU gets a contiguous part, all of them work at the same time.
#include <cstdio>
#include <cstdlib>
#include <vector>

#define BLOCK 256

__global__ void squareKernel(float* a, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        a[i] = a[i] * a[i];
    }
}

int main() {
    int gpus = 0;
    cudaGetDeviceCount(&gpus);
    if (gpus == 0) {
        printf("no CUDA device\n");
        return 1;
    }
    const int n = 1000003;                                // does not divide evenly
    float* h;
    cudaMallocHost((void**)&h, n * sizeof(float));        // pinned: needed for truly asynchronous copies
    for (int i = 0; i < n; i++) {
        h[i] = (float)(i % 1000);
    }
    std::vector<float*> d(gpus);
    std::vector<cudaStream_t> stream(gpus);
    std::vector<int> start(gpus + 1);
    for (int g = 0; g <= gpus; g++) {
        start[g] = (int)((long long)n * g / gpus);        // part g: start[g] .. start[g + 1] - 1
    }
    // First loop: hand out the work. Nothing here waits, so all GPUs run side by side.
    for (int g = 0; g < gpus; g++) {
        int m = start[g + 1] - start[g];
        cudaSetDevice(g);                                 // the calls below go to GPU g
        cudaMalloc((void**)&d[g], m * sizeof(float));
        cudaStreamCreate(&stream[g]);
        cudaMemcpyAsync(d[g], h + start[g], m * sizeof(float), cudaMemcpyHostToDevice, stream[g]);
        dim3 grid((m + BLOCK - 1) / BLOCK);
        dim3 block(BLOCK);
        squareKernel<<<grid, block, 0, stream[g]>>>(d[g], m);
        cudaMemcpyAsync(h + start[g], d[g], m * sizeof(float), cudaMemcpyDeviceToHost, stream[g]);
    }
    // Second loop: wait for everyone.
    for (int g = 0; g < gpus; g++) {
        cudaSetDevice(g);
        cudaStreamSynchronize(stream[g]);
        cudaStreamDestroy(stream[g]);
        cudaFree(d[g]);
    }
    int wrong = 0;
    for (int i = 0; i < n; i++) {
        float x = (float)(i % 1000);
        wrong += (h[i] != x * x);
    }
    printf("%d GPU(s), %d elements, wrong %d (%s)\n", gpus, n, wrong, cudaGetErrorString(cudaGetLastError()));
    cudaFreeHost(h);
}
