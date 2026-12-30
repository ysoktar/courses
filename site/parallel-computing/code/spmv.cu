// Sparse matrix-vector product y = A x with three kernels: CSR with one thread per row, CSR with one warp per row,
// and ELL (padded rows stored column by column).
#include <cstdio>
#include <cstdlib>

#define BLOCK 256
#define FULL 0xffffffffu

// CSR: row r owns the entries rowPtr[r] .. rowPtr[r + 1] - 1
__global__ void csrScalar(const int* rowPtr, const int* col, const float* val, const float* x, float* y, int rows) {
    int r = blockIdx.x * blockDim.x + threadIdx.x;
    if (r < rows) {
        float sum = 0;
        for (int k = rowPtr[r]; k < rowPtr[r + 1]; k++) {
            sum += val[k] * x[col[k]];
        }
        y[r] = sum;
    }
}

// The 32 lanes of a warp share one row: neighbouring lanes read neighbouring entries.
__global__ void csrVector(const int* rowPtr, const int* col, const float* val, const float* x, float* y, int rows) {
    int lane = threadIdx.x % 32;
    int r = blockIdx.x * (blockDim.x / 32) + threadIdx.x / 32;   // row = warp number in the grid
    if (r < rows) {
        float sum = 0;
        for (int k = rowPtr[r] + lane; k < rowPtr[r + 1]; k += 32) {
            sum += val[k] * x[col[k]];
        }
        for (int d = 16; d > 0; d /= 2) {
            sum += __shfl_down_sync(FULL, sum, d);
        }
        if (lane == 0) {
            y[r] = sum;
        }
    }
}

// ELL: every row has `width` slots; slot k of all rows is contiguous. col = -1 marks an empty slot.
__global__ void ell(const int* col, const float* val, const float* x, float* y, int rows, int width) {
    int r = blockIdx.x * blockDim.x + threadIdx.x;
    if (r < rows) {
        float sum = 0;
        for (int k = 0; k < width; k++) {
            int c = col[k * rows + r];
            if (c >= 0) {
                sum += val[k * rows + r] * x[c];
            }
        }
        y[r] = sum;
    }
}

template <typename T> T* toDevice(const T* h, int n) {
    T* d;
    cudaMalloc((void**)&d, n * sizeof(T));
    cudaMemcpy(d, h, n * sizeof(T), cudaMemcpyHostToDevice);
    return d;
}

int main() {
    // Random sparse matrix: row r has 1 .. 12 entries
    const int rows = 2000;
    const int width = 12;
    int* rowPtr = (int*)malloc((rows + 1) * sizeof(int));
    int* col = (int*)malloc(rows * width * sizeof(int));
    float* val = (float*)malloc(rows * width * sizeof(float));
    int* ecol = (int*)malloc(rows * width * sizeof(int));
    float* eval = (float*)malloc(rows * width * sizeof(float));
    float* x = (float*)malloc(rows * sizeof(float));
    float* want = (float*)malloc(rows * sizeof(float));
    float* y = (float*)malloc(rows * sizeof(float));
    int nnz = 0;
    for (int r = 0; r < rows; r++) {
        x[r] = (float)(r % 5);
    }
    for (int r = 0; r < rows; r++) {
        rowPtr[r] = nnz;
        int len = 1 + (r * 7) % width;
        want[r] = 0;
        for (int k = 0; k < width; k++) {
            ecol[k * rows + r] = -1;
            eval[k * rows + r] = 0;
            if (k < len) {
                int c = (r + k * 131) % rows;
                float v = (float)(1 + (r + k) % 4);
                col[nnz] = c;
                val[nnz] = v;
                nnz++;
                ecol[k * rows + r] = c;
                eval[k * rows + r] = v;
                want[r] += v * x[c];
            }
        }
    }
    rowPtr[rows] = nnz;

    int* d_ptr = toDevice(rowPtr, rows + 1);
    int* d_col = toDevice(col, nnz);
    float* d_val = toDevice(val, nnz);
    int* d_ecol = toDevice(ecol, rows * width);
    float* d_eval = toDevice(eval, rows * width);
    float* d_x = toDevice(x, rows);
    float* d_y = toDevice(x, rows);
    dim3 block(BLOCK);
    dim3 perRow((rows + BLOCK - 1) / BLOCK);          // one thread per row
    dim3 perWarp((rows + BLOCK / 32 - 1) / (BLOCK / 32));   // one warp per row: 8 rows per block
    const char* names[] = {"CSR, thread per row", "CSR, warp per row", "ELL"};
    for (int which = 0; which < 3; which++) {
        if (which == 0) {
            csrScalar<<<perRow, block>>>(d_ptr, d_col, d_val, d_x, d_y, rows);
        }
        if (which == 1) {
            csrVector<<<perWarp, block>>>(d_ptr, d_col, d_val, d_x, d_y, rows);
        }
        if (which == 2) {
            ell<<<perRow, block>>>(d_ecol, d_eval, d_x, d_y, rows, width);
        }
        cudaMemcpy(y, d_y, rows * sizeof(float), cudaMemcpyDeviceToHost);
        int wrong = 0;
        for (int r = 0; r < rows; r++) {
            wrong += (y[r] != want[r]);               // small whole numbers: the float sums are exact
        }
        printf("%-20s wrong rows %d\n", names[which], wrong);
    }
    printf("%d non-zeros; ELL stores %d slots (%.0f%% padding)\n", nnz, rows * width, 100.0 * (rows * width - nnz) / (rows * width));
    printf("(%s)\n", cudaGetErrorString(cudaGetLastError()));
}
