// Thrust, the C++ template library that ships with the CUDA Toolkit: the patterns of the previous pages in a few calls.
#include <cstdio>
#include <thrust/device_vector.h>
#include <thrust/host_vector.h>
#include <thrust/copy.h>
#include <thrust/reduce.h>
#include <thrust/scan.h>
#include <thrust/sort.h>
#include <thrust/transform.h>

struct IsBig {
    __host__ __device__ bool operator()(int x) const {
        return x >= 50;
    }
};

struct Axpy {
    float a;
    __host__ __device__ float operator()(float x, float y) const {
        return a * x + y;
    }
};

int main() {
    const int n = 1000;
    thrust::host_vector<int> h(n);
    for (int i = 0; i < n; i++) {
        h[i] = (i * 37) % 100;
    }
    thrust::device_vector<int> d = h;                       // cudaMalloc + cudaMemcpy

    int sum = thrust::reduce(d.begin(), d.end());
    thrust::device_vector<int> prefix(n);
    thrust::exclusive_scan(d.begin(), d.end(), prefix.begin());
    int last = prefix[n - 1];                               // a one-element copy to the host
    printf("reduce %d, exclusive_scan last %d + %d\n", sum, last, h[n - 1]);

    thrust::device_vector<int> big(n);
    int kept = thrust::copy_if(d.begin(), d.end(), big.begin(), IsBig()) - big.begin();
    printf("copy_if kept %d of %d\n", kept, n);

    // Histogram: sort, then count equal neighbours
    thrust::sort(d.begin(), d.end());
    thrust::device_vector<int> ones(n, 1);
    thrust::device_vector<int> bin(n);
    thrust::device_vector<int> count(n);
    int bins = thrust::reduce_by_key(d.begin(), d.end(), ones.begin(), bin.begin(), count.begin()).first - bin.begin();
    int firstCount = count[0];
    printf("sort + reduce_by_key: %d bins, bin 0 has %d elements\n", bins, firstCount);

    thrust::device_vector<float> x(n, 2.0f);
    thrust::device_vector<float> y(n, 1.0f);
    thrust::transform(x.begin(), x.end(), y.begin(), y.begin(), Axpy{3.0f});   // y = 3 x + y
    float total = thrust::reduce(y.begin(), y.end());
    printf("transform (axpy): sum of y = %.0f\n", total);
}
