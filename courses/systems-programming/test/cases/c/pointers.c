#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#define STR(x) #x
#define JOIN(a, b) a##b
#ifdef MISSING
#error never
#elif defined(MAX) && MAX(2, 3) == 3
#define OK 1
#endif
typedef int (*Op)(int, int);
typedef struct { char name[12]; int marks[3]; struct { int day, month; } born; } Student;
static int add(int a, int b) { return a + b; }
static int sub(int a, int b) { return a - b; }
int apply(Op f, int a, int b) { return f(a, b); }
void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }
void change(Student s) { s.marks[0] = 0; strcpy(s.name, "x"); }
void change2(Student *s) { s->marks[0] = 0; strcpy(s->name, "Can"); }
int by_name(const void *a, const void *b) { return strcmp(*(char **)a, *(char **)b); }
char *upper(char *s) { for (char *p = s; *p; p++) if (*p >= 'a' && *p <= 'z') *p -= 32; return s; }
int length(const char *s) { const char *p = s; while (*p) p++; return p - s; }
int fib(int n) { static int calls; calls++; if (n < 2) { return n; } int r = fib(n - 1) + fib(n - 2); if (n == 10) printf("calls %d\n", calls); return r; }
struct tree { int key; struct tree *left, *right; };
struct tree *insert(struct tree *t, int k) { if (!t) { t = calloc(1, sizeof *t); t->key = k; } else if (k < t->key) t->left = insert(t->left, k); else t->right = insert(t->right, k); return t; }
void inorder(struct tree *t) { if (t) { inorder(t->left); printf("%d ", t->key); inorder(t->right); } }
void drop(struct tree **t) { if (*t) { drop(&(*t)->left); drop(&(*t)->right); free(*t); *t = NULL; } }
int main(void) {
  printf("%d %s %d %d\n", MAX(3, 7), STR(a + b), JOIN(1, 2), OK);
  int x = 3, y = 4; swap(&x, &y); printf("%d %d %d %d\n", x, y, apply(add, 5, 6), apply(&sub, 5, 6));
  Student s = { "Ada", { 90, 80, 70 }, { 10, 12 } }, t = s; change(s); printf("%s %d\n", s.name, s.marks[0]); change2(&s); printf("%s %d %s %d %lu\n", s.name, s.marks[0], t.name, t.born.month, sizeof(Student));
  char *w[] = { "pear", "apple", "fig" }; qsort(w, 3, sizeof(char *), by_name); for (int i = 0; i < 3; i++) printf("%s%c", w[i], i < 2 ? ',' : '\n');
  char b[] = "make it"; printf("%s %d\n", upper(b), length(b)); printf("%d\n", fib(10));
  int m[2][3] = { { 1, 2, 3 }, { 4, 5, 6 } }, (*r)[3] = m + 1, *p = &m[0][0], **pp = &p; printf("%d %d %d %ld\n", (*r)[2], *(p + 4), **pp, (long)(&m[1][2] - p)); *pp += 2; printf("%d\n", *p);
  void *v = &x; printf("%d\n", *(int *)v); unsigned char *c = (unsigned char *)&(int){ 0x01020304 }; printf("%d%d%d%d\n", c[0], c[1], c[2], c[3]);
  struct tree *root = NULL; int ks[] = { 5, 2, 8, 1, 9, 3 }; for (unsigned i = 0; i < sizeof ks / sizeof ks[0]; i++) root = insert(root, ks[i]); inorder(root); drop(&root); printf("%s\n", root ? "left" : "gone");
  int n = 0, *a = NULL, cap = 0; for (int i = 0; i < 20; i++) { if (n == cap) { cap = cap ? cap * 2 : 4; a = realloc(a, cap * sizeof *a); } a[n++] = i * i; } printf("%d %d %d\n", n, cap, a[19]); free(a);
  int i = 0; while (1) { if (++i % 2) continue; if (i > 6) break; printf("%d ", i); } printf("| %d\n", i); int k = 10; k += k++ > 10 ? 1 : 2; printf("%d %d %d\n", 5 & 3 | 8, 6 ^ 3, ~5); printf("%d %d\n", !0 && 5 || 0, 3 > 2 > 1);
  return 0;
}
