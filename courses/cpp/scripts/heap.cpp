// Linked to a program while its steps are recorded: remembers every block of operator new, and never reuses one, so that a
// pointer to a deleted block still shows what it points to.
#include <cstdlib>
#include <new>
struct TracedBlock { void* at; std::size_t size; int freed; };
TracedBlock traced_blocks[8192];
int traced_count = 0;
static void* take(std::size_t n) { void* p = std::calloc(1, n ? n : 1); if (traced_count < 8192) traced_blocks[traced_count++] = {p, n, 0}; return p; }
static void give(void* p) { for (int i = traced_count; i-- > 0;) if (traced_blocks[i].at == p) { traced_blocks[i].freed = 1; return; } }
void* operator new(std::size_t n) { return take(n); }
void* operator new[](std::size_t n) { return take(n); }
void operator delete(void* p) noexcept { give(p); }
void operator delete[](void* p) noexcept { give(p); }
void operator delete(void* p, std::size_t) noexcept { give(p); }
void operator delete[](void* p, std::size_t) noexcept { give(p); }
