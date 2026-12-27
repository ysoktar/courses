#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/wait.h>
#include <signal.h>
#include <string.h>
#include <pthread.h>
int g = 0; pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;
void on(int s) { g++; write(1, "sig\n", 4); }
void *work(void *a) { int id = *(int*)a; for (int i = 0; i < 1000; i++) { pthread_mutex_lock(&mu); g++; pthread_mutex_unlock(&mu); } int *r = malloc(sizeof(int)); *r = id * 10; return r; }
int main() {
  int fd[2]; char buf[100]; pipe(fd); pid_t p = fork();
  if (p == 0) { close(fd[0]); dup2(fd[1], 1); close(fd[1]); char *a[] = {"/bin/echo", "from", "child", NULL}; execv(a[0], a); perror("execv"); exit(1); }
  close(fd[1]); int n = read(fd[0], buf, 99); buf[n] = 0; int st; pid_t w = waitpid(p, &st, 0); printf("%d %s%d %d\n", w == p, buf, WIFEXITED(st), WEXITSTATUS(st)); fflush(stdout);
  if (!fork()) exit(42); wait(&st); printf("%d %d\n", st, WEXITSTATUS(st)); fflush(stdout);
  signal(SIGUSR1, on); raise(SIGUSR1); raise(SIGUSR1); printf("g=%d\n", g); g = 0; fflush(stdout);
  p = fork(); if (!p) { int *z = NULL; *z = 1; } waitpid(p, &st, 0); printf("%d %d\n", WIFSIGNALED(st), WTERMSIG(st)); fflush(stdout);
  pthread_t t[4]; int id[4]; for (int i = 0; i < 4; i++) { id[i] = i; pthread_create(&t[i], NULL, work, &id[i]); } int s = 0; for (int i = 0; i < 4; i++) { void *r; pthread_join(t[i], &r); s += *(int*)r; free(r); } printf("%d %d\n", g, s); fflush(stdout);
  printf("buffered "); if (fork() == 0) { printf("x\n"); fflush(stdout); return 0; } wait(NULL); printf("x\n"); fflush(stdout); signal(SIGTERM, SIG_IGN); kill(getpid(), SIGTERM); execl("/bin/sh", "sh", "-c", "echo shell $0 $1; exit 3", "A", "B", NULL); return 9;
}
