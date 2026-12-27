#include <stdio.h>
#include <stdarg.h>
#include <string.h>
#include <limits.h>
#include <ctype.h>
#include <math.h>
#include <stdlib.h>
typedef struct node { int v; struct node *next; } Node;
typedef enum { RED, GREEN = 5, BLUE } Color;
union U { int i; float f; unsigned char b[4]; };
struct B { unsigned a : 3; signed b : 5; unsigned c : 10; } bf;
static int counter(void) { static int n = 10; return ++n; }
int sum(int n, ...) { va_list ap; va_start(ap, n); int s = 0; for (int i = 0; i < n; i++) s += va_arg(ap, int); va_end(ap); return s; }
double avg(int n, ...) { va_list ap; va_start(ap, n); double s = 0; for (int i = 0; i < n; i++) s += va_arg(ap, double); va_end(ap); return s / n; }
Node *push(Node *h, int v) { Node *n = malloc(sizeof *n); n->v = v; n->next = h; return n; }
struct P { double x, y; } add(struct P a, struct P b) { struct P r = { a.x + b.x, a.y + b.y }; return r; }
int glob[3][4] = { {1, 2, 3, 4}, {5, 6}, {[2] = 9} };
char *names[] = { "zero", "one", "two", NULL };
int (*ops[2])(int, ...) = { sum, sum }; // calls through a table
void mat(int n, int m, int a[n][m]) { for (int i = 0; i < n; i++) { for (int j = 0; j < m; j++) printf("%3d", a[i][j]); printf("\n"); } }
int main(void) {
  printf("%d %d %d\n", counter(), counter(), counter());
  printf("%d %.3f\n", sum(4, 1, 2, 3, 4), avg(3, 1.0, 2.0, 4.5));
  Node *h = NULL; for (int i = 0; i < 5; i++) h = push(h, i * i); for (Node *p = h; p; p = p->next) printf("%d->", p->v); puts("NULL"); while (h) { Node *t = h->next; free(h); h = t; }
  Color c = BLUE; printf("%d %lu\n", c, sizeof(Color)); union U u; u.f = 1.5f; printf("%x %d\n", u.i, u.b[3]);
  bf.a = 5; bf.b = -3; bf.c = 1023; printf("%u %d %u %lu\n", bf.a, bf.b, bf.c, sizeof bf);
  struct P p = add((struct P){1, 2}, (struct P){.y = 5, .x = 3}); printf("%.1f %.1f\n", p.x, p.y);
  mat(3, 4, glob); for (char **s = names; *s; s++) printf("%s ", *s); printf("%d\n", ops[1](2, 7, 8));
  int n = 4, v[n]; for (int i = 0; i < n; i++) v[i] = i * 2; printf("%lu %d\n", sizeof v, v[3]); int w[n][n + 1]; w[2][3] = 7; printf("%lu %d\n", sizeof w, w[2][3]);
  printf("%d %u %ld %lu\n", INT_MAX, UINT_MAX, LONG_MIN, ULONG_MAX); printf("%d %d %d\n", -7 / 2, -7 % 2, 7 >> 1); unsigned x = -1; printf("%u %d %d\n", x, x > 0, -1 < 1u); char ch = 200; printf("%d %d\n", ch, (unsigned char)ch);
  printf("%5.2f|%-8s|%08d|%+d|%x|%o|%c|%%|%e|%g\n", M_PI, "ab", -42, 5, 255, 8, 'z', 12345.678, 0.0001234); printf("%s %.3s %10.4s|\n", "abc", "abcdef", "abcdef"); printf("%*d|%-*d|%.*f\n", 6, 42, 6, 42, 2, 3.14159);
  int i = 5; i = i++ + 1; printf("%d %d\n", i, i-- - --i); printf("%d\n", 1 ? 2 : 3, 4); int a = 3, b = 4; a ^= b; b ^= a; a ^= b; printf("%d %d %d\n", a, b, (a, b)); do { a--; if (a == 2) continue; } while (a > 0); printf("%d\n", a);
  for (i = 0;; i++) { if (i == 3) goto out; switch (i) { case 0: printf("zero "); break; case 1: case 2: printf("few "); default: printf("d "); } } out: puts("end");
  char s[] = "Hello", t[10] = "xy"; printf("%lu %lu %d %c\n", sizeof s, sizeof t, t[5], s[1]); strcat(t, s + 1); puts(t); s[0] = tolower(s[0]); puts(s); printf("%d %d %d\n", strcmp("a", "b"), strcmp("b", "a"), strncmp("abc", "abd", 2)); printf("%s\n", strstr("hello world", "o w")); char line[] = "a,b;;c"; for (char *k = strtok(line, ",;"); k; k = strtok(NULL, ",;")) printf("[%s]", k); puts("");
  printf("%.2f %.2f %.0f %.0f %f\n", sqrt(2), pow(2, 10), floor(2.7), ceil(2.1), fabs(-3.5)); printf("%d %d %f\n", atoi("42abc"), atoi("x"), atof("3.25e2")); printf("%ld %lu\n", strtol("0x1F", NULL, 0), sizeof(long double)); float fl = 0.1f; double d = 0.1; printf("%d %.10f %.10f\n", fl == d, fl, d); printf("%d\n", (int)3.99); printf("%c%c\n", 'A' + 1, 'a' - 32); int arr[2][3] = {1, 2, 3, 4, 5, 6}; int (*q)[3] = arr; printf("%d %d %d\n", q[1][2], *(*(arr + 1) + 1), **arr); printf("%ld %ld\n", &arr[1][0] - &arr[0][0], (char*)&arr[1] - (char*)&arr[0]); const char *cs = "tab\tq\"\\\x41\101"; puts(cs);
  long long big = 1LL << 40; printf("%lld %llu %hd %hhd\n", big, (unsigned long long)big * 3, (short)70000, (char)300); printf("%p %p\n", NULL, (void*)16); printf("%i %5d%5d\n", 010, 1, 2); printf("%s\n", 1 ? "y" : "n"); short sh = 32767; sh++; printf("%d\n", sh); printf("%.3g %g %g %G\n", 1234567.0, 100000.0, 1000000.0, 1e-10);
  return 7;
}
