#include <stdio.h>
int f(int x) { printf("f%d ", x); return x; }
int main(void) {
  int a = 3, b = 0;
  if (f(1) && a > 2) puts("1");
  if (f(0) || a > 2 && b == 0) puts("2");
  if (f(1) && a > 5 || f(2) && !b) puts("3");
  while (f(a) && a-- > 1 && b < 9) b += 4;
  printf("%d %d %d\n", a, b, (f(4) == 4 && a) + (b && f(5)) * 2);
  return !(f(0) || b > 100);
}
