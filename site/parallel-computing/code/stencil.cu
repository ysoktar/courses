// 2D Laplace equation on a grid: Jacobi iteration (two arrays) and red-black Gauss-Seidel (one array, two colours).
// The boundary is fixed: 1 on the top edge, 0 on the others.
#include <cstdio>
#include <cstdlib>
#include <cmath>

// Jacobi: read the old grid u, write the new grid v.
__global__ void jacobi(const float* __restrict__ u, float* __restrict__ v, int nx, int ny) {
    int x = blockIdx.x * blockDim.x + threadIdx.x;
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    if (x >= nx || y >= ny) {
        return;                                          // the grid is rounded up: these threads have no point
    }
    int i = y * nx + x;
    if (x == 0 || x == nx - 1 || y == 0 || y == ny - 1) {
        v[i] = u[i];                                     // boundary: copy
    } else {
        v[i] = 0.25f * (u[i - 1] + u[i + 1] + u[i - nx] + u[i + nx]);
    }
}

// Red-black: update in place, only the points with (x + y) % 2 == colour. Their neighbours all have the other colour.
__global__ void redBlack(float* u, int nx, int ny, int colour) {
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    int x = 2 * (blockIdx.x * blockDim.x + threadIdx.x) + ((y + colour) & 1);
    if (x > 0 && x < nx - 1 && y > 0 && y < ny - 1) {
        int i = y * nx + x;
        u[i] = 0.25f * (u[i - 1] + u[i + 1] + u[i - nx] + u[i + nx]);
    }
}

void init(float* h, int nx, int ny) {
    for (int i = 0; i < nx * ny; i++) {
        h[i] = (i < nx) ? 1.0f : 0.0f;
    }
}

// Largest residual |average of the neighbours - u| over the interior points
float residual(const float* h, int nx, int ny) {
    float r = 0;
    for (int y = 1; y < ny - 1; y++) {
        for (int x = 1; x < nx - 1; x++) {
            int i = y * nx + x;
            r = fmaxf(r, fabsf(0.25f * (h[i - 1] + h[i + 1] + h[i - nx] + h[i + nx]) - h[i]));
        }
    }
    return r;
}

int main() {
    const int nx = 66;
    const int ny = 66;                                   // 64 x 64 interior points + boundary
    const int steps = 400;
    size_t bytes = nx * ny * sizeof(float);
    float* h = (float*)malloc(bytes);
    float *u;
    float *v;
    cudaMalloc((void**)&u, bytes);
    cudaMalloc((void**)&v, bytes);

    init(h, nx, ny);
    cudaMemcpy(u, h, bytes, cudaMemcpyHostToDevice);
    dim3 block(32, 4);                                   // blockDim = (32, 4, 1): wide in x, one warp per row
    dim3 grid((nx + 31) / 32, (ny + 3) / 4);             // gridDim  = (3, 17, 1)
    for (int k = 0; k < steps; k++) {
        jacobi<<<grid, block>>>(u, v, nx, ny);
        float* t = u;                                    // swap the pointers, not the data
        u = v;
        v = t;
    }
    cudaMemcpy(h, u, bytes, cudaMemcpyDeviceToHost);
    printf("Jacobi    %d steps: u(centre) = %.4f, residual = %.2e\n", steps, h[ny / 2 * nx + nx / 2], residual(h, nx, ny));

    init(h, nx, ny);
    cudaMemcpy(u, h, bytes, cudaMemcpyHostToDevice);
    dim3 halfGrid((nx / 2 + 31) / 32, (ny + 3) / 4);     // half as many points per row
    for (int k = 0; k < steps; k++) {
        redBlack<<<halfGrid, block>>>(u, nx, ny, 0);
        redBlack<<<halfGrid, block>>>(u, nx, ny, 1);     // a second launch: the first colour is finished
    }
    cudaMemcpy(h, u, bytes, cudaMemcpyDeviceToHost);
    printf("Red-black %d steps: u(centre) = %.4f, residual = %.2e\n", steps, h[ny / 2 * nx + nx / 2], residual(h, nx, ny));
    printf("(converged value at the centre: about 0.25)\n(%s)\n", cudaGetErrorString(cudaGetLastError()));
    cudaFree(u);
    cudaFree(v);
    free(h);
}
