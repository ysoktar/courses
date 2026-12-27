#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <signal.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <sys/wait.h>
volatile sig_atomic_t hits = 0;
void on(int s) { hits++; printf("handler %d, hits %d\n", s, hits); fflush(stdout); }
void quiet(int s) { hits += 100; }
int main() {
  signal(SIGUSR1, on); sigset_t b, old, pend; sigemptyset(&b); sigaddset(&b, SIGUSR1);
  sigprocmask(SIG_BLOCK, &b, &old); raise(SIGUSR1); raise(SIGUSR1); raise(SIGUSR1); sigpending(&pend); printf("blocked, hits %d, pending %d\n", hits, sigismember(&pend, SIGUSR1)); fflush(stdout);
  sigprocmask(SIG_SETMASK, &old, NULL); printf("unblocked, hits %d\n", hits); fflush(stdout);
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = quiet; sigemptyset(&sa.sa_mask); sigaction(SIGALRM, &sa, NULL);
  alarm(1); int r = pause(); printf("pause %d %s hits %d\n", r, errno == EINTR ? "EINTR" : "?", hits); alarm(3); printf("left %u\n", alarm(0)); fflush(stdout);
  mkfifo("fifo", 0644); int st; pid_t p = fork();
  if (!p) { int fd = open("fifo", O_WRONLY); write(fd, "through the fifo", 16); close(fd); exit(4); }
  int fd = open("fifo", O_RDONLY); char buf[50]; int n = read(fd, buf, 49); buf[n] = 0; printf("%s, then %ld\n", buf, (long)read(fd, buf, 49)); close(fd); wait(&st); printf("%d\n", WEXITSTATUS(st)); fflush(stdout);
  int q[2]; pipe(q); if (!(p = fork())) { close(q[0]); signal(SIGPIPE, SIG_IGN); exit(0); } wait(NULL); close(q[0]); signal(SIGPIPE, SIG_IGN); long w = write(q[1], "x", 1); printf("%ld %s\n", w, strerror(errno)); fflush(stdout);
  if (!(p = fork())) { while (1) pause(); } sleep(1); kill(p, SIGTERM); waitpid(p, &st, 0); printf("%d %d %d\n", WIFSIGNALED(st), WTERMSIG(st), kill(p, 0)); fflush(stdout);
  if (!(p = fork())) { execlp("sh", "sh", "-c", "kill -9 $$", NULL); } wait(&st); printf("%d\n", st); fflush(stdout); return execvp("nothere", (char *[]){ "nothere", NULL });
}
