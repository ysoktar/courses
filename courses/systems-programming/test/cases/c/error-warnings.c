#include <stdio.h>
int noret(int a);
int main() {
  int unused, x = 3; long l = 3;
  if (x = 5) printf("%d\n", l);
  printf("%d %d\n", x); scanf("%d", x); printf("%s\n", x);
  return 0;
}
int noret(int a) { if (a) return 1; }
