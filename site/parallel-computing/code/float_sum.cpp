// Floating-point addition is not associative: the same numbers summed in a different order give a different result.
#include <cstdio>
#include <vector>

// Tree sum: what a parallel reduction does
float treeSum(const std::vector<float>& a, int lo, int hi) {
    if (hi - lo == 1) {
        return a[lo];
    }
    int mid = lo + (hi - lo) / 2;
    return treeSum(a, lo, mid) + treeSum(a, mid, hi);
}

int main() {
    const int n = 1 << 25;                       // 33,554,432 ones
    std::vector<float> a(n, 1.0f);
    float serial = 0;
    for (float x : a) {
        serial += x;                             // stops growing at 2^24: 16777216 + 1 rounds back to 16777216
    }
    printf("serial float sum : %.0f\n", serial);
    printf("tree float sum   : %.0f\n", treeSum(a, 0, n));
    float big = 1e8f;
    float left = (big + -big) + 1.0f;
    float right = big + (-big + 1.0f);
    printf("(1e8 - 1e8) + 1 = %g,  1e8 + (-1e8 + 1) = %g\n", left, right);
}
