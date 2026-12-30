// When does the GPU pay off? Measures the copy speed of the host-device link and compares the total GPU time
// (copy in + kernel + copy out) with the same work on one CPU core, for more and more operations per element.
#include <cstdio>
#include <cstdlib>
#include <chrono>

#define BLOCK 256

double now() {
    using namespace std::chrono;
    return duration<double, std::milli>(steady_clock::now().time_since_epoch()).count();
}

// `rounds` multiply-adds per element: 2 * rounds floating-point operations
__host__ __device__ float work(float x, int rounds) {
    float y = x;
    for (int k = 0; k < rounds; k++) {
        y = y * 0.999f + 0.5f;
    }
    return y;
}

__global__ void workKernel(float* a, int n, int rounds) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        a[i] = work(a[i], rounds);
    }
}

int main() {
    const int n = 1 << 22;                               // 4 Mi floats = 16 MiB
    size_t bytes = n * sizeof(float);
    float* h;
    float* d;
    cudaMallocHost((void**)&h, bytes);                   // pinned memory: the faster copy
    cudaMalloc((void**)&d, bytes);
    for (int i = 0; i < n; i++) {
        h[i] = (float)(i % 100);
    }
    dim3 grid((n + BLOCK - 1) / BLOCK);
    dim3 block(BLOCK);
    workKernel<<<grid, block>>>(d, n, 1);                // warm-up: the first launch also creates the CUDA context
    cudaDeviceSynchronize();
    volatile float sink = 0;
    printf("%8s %10s %10s %10s %10s %10s\n", "flop/el", "in (ms)", "kernel", "out", "GPU total", "CPU");
    for (int rounds = 1; rounds <= 256; rounds *= 4) {
        double t0 = now();
        cudaMemcpy(d, h, bytes, cudaMemcpyHostToDevice);
        double t1 = now();
        workKernel<<<grid, block>>>(d, n, rounds);
        cudaDeviceSynchronize();                         // without this only the launch would be timed
        double t2 = now();
        cudaMemcpy(h, d, bytes, cudaMemcpyDeviceToHost);
        double t3 = now();
        float s = 0;
        for (int i = 0; i < n; i++) {
            s += work((float)(i % 100), rounds);
        }
        sink = sink + s;
        double t4 = now();
        printf("%8d %10.2f %10.2f %10.2f %10.2f %10.2f  %s\n", 2 * rounds, t1 - t0, t2 - t1, t3 - t2, t3 - t0, t4 - t3,
               t3 - t0 < t4 - t3 ? "GPU wins" : "CPU wins");
    }
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFreeHost(h);
    cudaFree(d);
}
