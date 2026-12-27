#### args args:x y|z|3
echo $0 $# "$1" $*; for a in "$@"; do echo "<$a>"; done; for a in $@; do echo "<$a>"; done; for a in "$*"; do echo "<$a>"; done
shift; echo $1 $#; shift 5; echo $? $#; set -- a b c; echo $2
IFS=,; echo "$*"; echo $*
#### quoting
a="x   y"; echo $a; echo "$a"; echo '$a' \$a "\$a \"q\" \\ \n"; echo $'a\tb\n'c; echo a\
b; echo "a
b"; echo "${a}z" ${a%% *} ${a#* }; echo -n hi; echo; echo -e "a\tb\\c d"; echo; echo -e 'x\101\x41'
#### split
s=" a  b c "; set -- $s; echo $#; IFS=:; p="x:y::z:"; set -- $p; echo $# "$3"; for i in $p; do echo "[$i]"; done; IFS=' :'; p=" x : y::z "; for i in $p; do echo "[$i]"; done
#### params
unset u; e=""; echo ${u:-def} ${u-def2} ${e:-x} "${e-y}" ${u:=set} $u ${u:+alt} ${nope:+no}; f=/a/b/c.tar.gz; echo ${f##*/} ${f%.*} ${f%%.*} ${f#*/} ${#f} ${f/b/X} ${f//[ac]/_} ${f:3} ${f:3:2} ${f: -2} ${f:0:-3}; x=hello; echo ${x^} ${x^^} ${x^^[lo]}; echo ${x/#he/J} ${x/%lo/p}; y=x; echo ${!y}
echo ${zz:?missing}; echo after
#### arith
x=5; echo $((x+3)) $((x**2)) $((x/2)) $((x%3)) $((-7/2)) $((-7%3)) $((x>3&&x<10)) $((x==5?10:20)); ((x+=2)); echo $x; ((x++)); echo $x $((x--)) $x $((--x)); echo $((0x1f)) $((010)) $((2#1011)) $((1<<4|3)) $((~5)) $((!0)); ((0)); echo $?; ((5)); echo $?; let y=3*4 z=y+1; echo $y $z; i=0; echo $((i+=1, i*10)); a[2]=7; echo $((a[2]*2)) $((a[1+1]+1))
echo $((9223372036854775807+1))
#### aritherr
echo $((1/0)); echo next; x="a b"; echo $((x)); echo n2
#### aritherr2
echo $((3 +)); echo n
#### aritherr3
((1/0)); echo $?; echo $((08)); echo n
#### expr
expr 1 + 2; expr 3 \* 4; expr 10 / 3; expr 10 % 3; expr 5 \> 3; expr abc = abd; echo $?; expr 1 - 1; echo $?; expr length hello; expr substr hello 2 3; expr index hello l; expr abc123 : '[a-z]*'; expr abc123 : '[a-z]*\(.*\)'; expr 3 + a; echo $?; expr 1 +; expr 1 2; expr \( 1 + 2 \) \* 3; expr 1/0; expr 1 / 0; expr
#### test
[ 3 -lt 5 ] && echo a; [ abc = abc ] && echo b; [ -z "" ] && echo c; [ -n "" ] || echo d; [ "a" \< "b" ] && echo e; [ 3 -eq x ]; echo $?; [ ]; echo $?; [ a b ]; echo $?; [ a b c ]; echo $?; [ -f script.sh -a -d . ] && echo f; [ ! -e nope ]; echo $?; test 5 -gt 3 -o 1 -gt 2; echo $?; x="a b"; [ $x = a ]; echo $?; [ 1 -eq 1; echo $?
#### dtest
x="a b"; [[ $x == a* ]] && echo 1; [[ $x == "a*" ]] || echo 2; [[ abc123 =~ ^([a-z]+)([0-9]+)$ ]] && echo ${BASH_REMATCH[1]} ${BASH_REMATCH[2]}; [[ -f nope || 3 -gt 2 && ! -z x ]] && echo 3; [[ b > a ]] && echo 4; y=5; [[ y -eq 5 ]] && echo 5; [[ -d . && -n $x ]]; echo $?
#### if
if true; then echo a; elif false; then echo b; else echo c; fi; if false; then echo a; elif [ 1 = 1 ]; then echo b; fi; if false; then echo x; fi; echo $?; if ! false; then echo n; fi; ! true; echo $?
#### loops
for i in 1 2 3 4 5; do if [ $i = 2 ]; then continue; fi; if [ $i = 4 ]; then break; fi; echo $i; done; i=0; while [ $i -lt 3 ]; do echo w$i; i=$((i+1)); done; until [ $i -eq 0 ]; do i=$(expr $i - 1); echo u$i; done; for ((i=0;i<3;i++)); do echo -n "$i "; done; echo; for i in a b; do for j in 1 2 3; do [ $j = 2 ] && continue 2; echo $i$j; done; done; for i in {1..3}{a,b}; do echo -n $i,; done; echo; for ((;;)); do break; done; while :; do break; done; echo $?
#### case
for x in apple 12 -h "" a.txt yes; do case $x in [0-9]*) echo num;; -h|--help) echo help;; "") echo empty;; *.txt) echo text;; [yY]es) echo y;; *) echo other $x; esac; done
#### func
f() { echo "f: $1 $# $0"; local v=in; g; return 3; }; g() { echo "g sees $v"; }; v=out; f a b; echo $? $v; function h { echo h; }; h; r() { if [ $1 -le 1 ]; then echo 1; else echo $(( $1 * $(r $(($1-1))) )); fi; }; r 6; nofunc; echo $?; q() { return 300; }; q; echo $?; unset -f h; h
#### heredoc
x=5; cat <<A
val $x $((x+1)) $(echo cmd) \$x
  two
A
cat <<'B'
raw $x
B
cat <<-C
	tab
	C
tr a-z A-Z <<< "here $x"; while read a b; do echo "$b-$a"; done <<X
1 2
3 4 5
X
#### redir
echo a > f; echo b >> f; cat f; ls nope 2>/dev/null; echo $?; ls nope > o 2>&1; cat o; ls nope &> o2; cat o2; cat < f | wc -l; echo err >&2; { echo 1; echo 2; } > g; cat g; (echo sub; exit 4); echo $?; cat < nope; echo $?; echo > d1/x; exec 3> h; echo three >&3; exec 3>&-; cat h; echo y >&3; exec 4<f; read -u 4 l; echo $l
#### pipes
echo -e "c\na\nb" | sort | head -2; false | true; echo $?; true | false; echo $?; false | true | false; echo ${PIPESTATUS[@]}; set -o pipefail; false | true; echo $?; echo x | read v; echo "[$v]"; n=0; echo -e "1\n2" | while read l; do n=$((n+l)); echo $n; done; echo $n; yes | head -3; seq 3 | xargs echo; seq 5 | xargs -n 2 echo; seq 3 | xargs -I X echo "<X>"
#### subst
x=$(echo hi; echo there); echo $x; echo "$x"; y=`echo \`echo in\``; echo $y; echo $(echo "a  b") "$(echo "a  b")"; x=$(false); echo $?; echo $(exit 3) $?; z=$(cat <<E
in here
E
); echo $z; echo "$(printf 'a\n\n\n')|"
#### array
a=(1 "two w" 3); echo ${a[1]} ${#a[@]} ${a[@]:1:1} ${!a[@]} $a; a+=(4); a[7]=x; echo "${a[*]}" ${!a[@]}; for i in "${a[@]}"; do echo "<$i>"; done; unset a[1]; echo ${#a[@]} ${a[-1]}; b=(); echo ${#b[@]}; c=($(seq 3)); echo ${c[2]}; declare -A m; m[k]=v; m["a b"]=2; echo ${m[k]} ${m[a b]} ${#m[@]}; declare -a z=(x y); echo ${z[@]/x/q}; echo ${#a[1]} ${#a}; d=([3]=c d); echo ${!d[@]}; for i in ${a[*]}; do echo $i; done
#### printf
printf "%s %d %05.2f|%-5s|%5s|\n" a 12 3.14159 ab cd; printf "%d %d\n" 1 2 3; printf "%x %o %X %c %e\n" 255 8 255 hello 12345.678; printf "%s\n" a b c; printf "no newline"; printf "\n%%|%5d|%-5d|%+d\n" 3 4 5; printf "%d\n" abc; echo $?; printf "%b" 'a\tb\n'; printf "%q\n" "a b"; printf "%s is %d years old.\n" Ahmet 23; printf "%.3s\n" abcdef; printf "%*d\n" 6 42; printf "%d %s\n"; printf "%d\n" 0x1f 010 "'A"
#### read
read a b; echo "$b|$a"; read n; echo $((n+1)); read l; echo "$? $l"; read z; echo $? "[$z]"
#### read2
while read -r line; do echo "($line)"; done; echo "a:b:c" | { IFS=: read x y; echo $x $y; }; echo ' a\tb ' | { read q; echo "[$q]"; }; echo ' a\tb ' | { IFS= read -r q; echo "[$q]"; }; echo "1 2 3" | { read -a arr; echo ${#arr[@]} ${arr[1]}; }
#### glob
touch a.txt b.txt c1 c2 .hid "sp ace"; mkdir d; touch d/x.txt; echo *; echo *.txt; echo c[0-9] c[!1] ?1; echo nomatch*; echo "*"; echo */*.txt; echo .h*; x='*.txt'; echo $x "$x"; echo {a,b}.txt {x,y}{1,2} {3..1} {a..e..2} a{b}c {01..03}; for f in *; do echo "[$f]"; done; ls [ab]*; echo d/; ls -d */
#### jobs
sleep 0.2 & echo started; wait $!; echo $?; (exit 5) & wait $!; echo $?; f() { sleep 0.1; echo bg done; }; f & f & wait; echo all; sleep 5 & p=$!; kill $p; wait $p; echo $?; kill -0 $p; echo $?; kill 999999; kill abc
#### trap
trap 'echo bye $?' EXIT; trap 'echo got usr1' USR1; kill -USR1 $$; echo mid; trap - USR1; trap; exit 3
#### syntax
echo before
if true; then echo x; fi fi
echo after
#### syntax2
echo a
for i in 1 2; do echo $i
#### syntax3
echo "abc
echo d
#### special
echo "$?"; ls script.sh; type cat cd if nofoo; type -t echo; command -v cat; x=1; export x; bash -c 'echo $x $0'; y=2 bash -c 'echo "$y"'; echo "[$y]"; eval 'echo ev $x'; echo 'z=9; echo src $1' > lib; . ./lib arg; echo $z; source nofile; echo $?
#### script
cat > t.sh <<'E'
#!/bin/bash
echo "in $0 $1"; exit 6
E
./t.sh a; echo $?; bash t.sh b; echo $?; chmod +x t.sh; ./t.sh a; echo $?; ./none; echo $?; mkdir dd; ./dd; echo $?; dd2/x; PATH=.:$PATH; t.sh q
#### set
set -e; false || echo ok; if false; then :; fi; echo here; false; echo never
#### setu
set -u; echo $undefinedvar; echo never
#### setx
set -x; a=3; echo $a "b c"; [ $a = 3 ]; for i in 1 2; do echo $i; done
#### readonly
readonly R=5; R=6; echo never
#### local
local x=1; f() { local a=1 b=$1 c; c=$((a+b)); echo $c; unset a; echo "[$a]"; }; f 4; echo "[$a$b$c]"; return 3; echo x; break; echo y
#### nested
f() { for i in "$@"; do case $i in a) return 1;; *) (( i > 2 )) && { echo big $i; continue; }; echo small $i;; esac; done; }; f 1 2 3 a 5; echo $?; f 3 | tr 0-9 A-J; { f 1; f 4; } | cat -n
#### comments
# whole line
echo a # rest
echo a#b '#c' "#d"; echo ${#a}
#### getopts args:-a|-b|val|-x|rest
while getopts "ab:" o; do case $o in a) echo A;; b) echo B $OPTARG;; ?) echo bad;; esac; done; shift $((OPTIND-1)); echo $@
#### chain
false && echo a || echo b && echo c; true || echo d; (cd / ; pwd); pwd | grep -c /; { false; true; } && echo e; ! false && echo f; false; echo $?
#### dirs
mkdir -p a/b/c; cd a/b/c; cd ../..; basename $(pwd); cd -> /dev/null; basename $PWD; cd nope; echo $?; cd ~; cd a; cd; basename "$(pwd)" | wc -l; mkdir a; mkdir x/y; rmdir a; echo $?; ls a/b; echo ~nobodyx
#### grep
printf 'High5 a\nHighlander b\nno match here\nx_y_z\nab1c\nend7\nfoo2 bar\nZebra 12a3\n\nHIGH\n' > t; egrep -w 'High.{2,}' t; echo --; grep -n 'a' t; grep -c a t; grep -v a t; grep -i high t; grep -o '[0-9]' t; grep -E '^(ab|end)' t; grep -w '[^ ]*_[^ ]*_[^ ]*' t; grep -q foo t; echo $?; grep zzz t; echo $?; grep a nofile; echo $?; grep -l foo t script.sh; grep -h foo t script.sh | wc -l; grep '^$' t; egrep '[[:digit:]]$' t; grep 'a\+' t; grep 'a*b\{1\}' t; echo 'a.b' | grep -F '.'; echo axb | grep -F .; egrep -w '[^zZ]*[^zZ0-9]+[0-9]+[^zZ0-9]+[^zZ]*' t
#### grep2
printf 'one\ntwo\nthree\nfour\nfive\n' > t; grep -A1 two t; grep -B1 -n four t; grep -x two t; grep -e one -e five t; grep -m1 o t; grep -nv o t; cat t | grep -c .; grep -E 'o{1}|e$' t; grep '(' t; echo $?; grep -E '(' t; echo $?; grep '[' t; echo $?; echo 'f(x)' | grep 'f(x)'; echo 'aab' | grep -E '(a)\1b'; mkdir s; echo two > s/q; grep -r two . | sort; grep -ow 't[a-z]*' t; echo "a+b" | grep 'a+b'; echo "aab" | egrep 'a+b'
#### tr
echo "Hello, World! 123" | tr -d '[:punct:]'; echo "Hello World" | tr '[:upper:][:lower:]' '[:lower:][:upper:]'; echo hello | tr a-y b-z; echo "a  b   c" | tr -s ' '; echo abc | tr abc d; echo "Hello 123" | tr -cd '0-9'; echo; echo "a,b;c" | tr ',;' '\n\t'; echo "aabbcc" | tr -s 'a-b'; echo "hello, there" | tr '[:punct:]' ' '; tr a; echo x | tr -d; echo hello | tr -s l; echo "x-y" | tr '-' '_'; echo abc | tr 'a-c' 'A-C' | tr -d B; echo "one two" | tr -c 'a-z\n' '#'
#### sort
printf 'banana 3\napple 10\ncherry 2\napple 1\n' > t; sort t; sort -r t; sort -k2 -n t; sort -k 2n t; sort -nk2,2 -r t; sort -u -k1,1 t; printf '10\n9\n2\n33\n2\n' | sort; printf '10\n9\n2\n33\n2\n' | sort -n | uniq -c; printf '3:b\n1:a\n' | sort -t: -k2; printf 'B\na\nC\n' | sort; printf 'B\na\nC\n' | sort -f; sort nofile; echo $?; sort t -o u; cat u; printf 'a\na\nb\na\n' | uniq; printf 'a\na\nb\n' | uniq -d; printf 'a\na\nb\n' | uniq -u
#### headtail
seq 20 > t; head t; head -n 3 t; head -2 t; tail -n 2 t; tail -3 t; tail -n +19 t; head -n -18 t; head -c 5 t; echo; head -n1 t script.sh | wc -l; echo -e "a\nb" > u; head -n 1 t u; head nofile; echo $?; tail -c 3 t; seq 100 | head -n 50 | tail -n 1
#### wc
printf 'one two\nthree\n' > t; wc t; wc -l t; wc -w < t; wc -c t; cat t | wc; cat t | wc -l; wc -l t script.sh; wc t t; printf 'no newline' | wc -l; ls | wc -l; wc nofile; echo $?; wc -lw t; echo -n "çş" | wc -m
#### cut
printf 'a:b:c\nd:e:f\nnosep\n' > t; cut -d: -f2 t; cut -d: -f1,3 t; cut -d: -f2- t; cut -c1-3 t; cut -c2 t; cut -s -d: -f1 t; echo 'x	y' | cut -f2; paste -d, t t; paste -s t; rev t; tac t; nl t
#### sed
printf 'hello world\nfoo bar\nhello again\n' > t; sed 's/hello/bye/' t; sed 's/o/0/g' t; sed 's/o/0/2' t; sed -n '2p' t; sed '1d' t; sed '/foo/d' t; sed -n '/hello/p' t; sed '2,3s/a/A/g' t; sed 's/\(h[a-z]*\) \(.*\)/\2 \1/' t; sed -E 's/([a-z]+) ([a-z]+)/\2-\1/' t; sed 's/[aeiou]/<&>/g' t; sed '$d' t; sed 's#/#-#g' <<< a/b/c; sed -e 1d -e 's/f/F/' t; sed 'y/abc/xyz/' t; sed 2q t; sed '2i\new' t; sed '1a after' t; sed 's/x' t; echo $?; sed 's/HELLO/x/I' t; sed -n '$=' t; sed '1!d' t
#### find
mkdir -p d/e d/f; touch d/a.txt d/e/b.txt d/e/c.c d/f/Lib1; echo xx > d/f/big; find d | sort; find d -name '*.txt' | sort; find d -type d | sort; find d -type f -name '[A-Z]*'; find d -maxdepth 1 | sort; find d -empty -type f | sort; find d -name '*.c' -o -name 'big' | sort; find d ! -name '*.*' -type f | sort; find d -name '*.txt' -exec echo got {} \; | sort; find nodir; echo $?; find d -name "????" | sort; find d -size +0 -type f; find . -name '*.txt' | sort | xargs -n1 basename; cd d; find . -name "b*" | sort; find "$PWD" -name 'a.txt' | grep -c '^/'; find -name a.txt; find . -foo; find ../d/e -type f | sort
#### files
mkdir d; echo 1 > a; cp a b; cat b; cp a d; ls d; cp a d/z; ls d; cp d e; echo $?; cp -r d e; ls e; mv a c; ls; mv c d; ls d; mv nofile x; echo $?; cp nofile x; cp a; cp; mv b; mkdir d; mkdir q/w; rmdir d; rmdir nodir; touch x y; mv x y; mv y d/; mv d/z .; ls; cat z d/y; cp b z nodir; cp b z e; ls e; touch nodir/x; cp b b; mv e g; ls -1 g
#### chmod
echo 'echo hi' > a; chmod 644 a; stat -c '%a %A' a; ./a; echo $?; chmod +x a; stat -c %A a; ./a; chmod 000 a; cat a; chmod u=rw,g=r,o= a; stat -c '%a' a; chmod g+w,o+r a; stat -c %a a; chmod a-r a; stat -c %A a; chmod 755 a; stat -c %A a; chmod u-x,go-rx a; stat -c %A a; chmod zz a; chmod 777 nofile; mkdir d; chmod -x d; cd d; ls d; chmod 755 d; stat -c %A d; umask
#### diff
printf 'a\nb\nc\nd\n' > x; printf 'a\nB\nc\nd\ne\n' > y; diff x y; echo $?; diff x x; echo $?; diff -q x y; cmp x y; cmp x x; echo $?; printf 'a\nc\nd\n' > z; diff x z; diff z x; diff x nofile; echo $?
#### tee
echo hi | tee a b; cat a b; echo more | tee -a a > /dev/null; cat a; seq 3 | tee n | tac; cat n; echo x | cat - a; cat -n a; cat -b a; cat -E a; cat a nofile b; echo $?
#### paths
basename /a/b/c.txt; basename /a/b/c.txt .txt; dirname /a/b/c.txt; dirname c; dirname /a; basename /a/b/; dirname /a/b/; seq 1 2 7; seq 3 -1 1; seq -w 8 10; seq 0.5 0.5 2; seq -s, 4; seq a; date -d @0 +%Y >/dev/null; true; yes no | head -2; echo done
#### xargs
printf 'a b\nc\n' | xargs; printf 'a b\nc\n' | xargs -n1; printf 'x\ny\n' | xargs -I{} echo "[{}]" end; echo "1 2 3" | xargs -n2 echo n:; printf '"q r" s\n' | xargs -n1; echo a | xargs -t echo; touch f1 f2; ls f* | xargs -I% cp % %.bak; ls; echo | xargs echo none; echo f1 f2 | xargs wc -c; false | xargs -r echo; echo nofile | xargs cat; echo $?
#### base5
n=0; to5() { local x=$1 r=""; while :; do r=$((x%5))$r; x=$((x/5)); [ $x -eq 0 ] && break; done; echo $r; }; for i in 0 4 5 24 25 125; do to5 $i; done; for f in $(seq 1 7); do touch file$(to5 $f); done; ls file*
#### avg
printf 'Ali 80 90\nVeli 70 65\n' > g; while read name a b; do s=$((a+b)); printf "%s %d.%d\n" $name $((s/2)) $((s%2*5)); done < g; total=0; for x in $(cut -d' ' -f2 g); do total=`expr $total + $x`; done; echo $total
#### pal
pal() { local s=$1 r="" i; for ((i=${#s}-1;i>=0;i--)); do r=$r${s:i:1}; done; [ "$s" = "$r" ]; }; for w in kayak abc "" a abba; do pal "$w"; echo "$w $?"; done; if pal level; then echo yes; fi
#### rename
touch a.TXT b.TXT "c d.TXT"; for f in *.TXT; do mv "$f" "${f%.TXT}.txt"; done; ls; i=1; for f in *.txt; do mv "$f" $(printf "f%03d.txt" $i); i=$((i+1)); done; ls; for f in f*; do n=$(echo $f | tr a-z A-Z); mv $f $n; done; ls
#### listdir
mkdir d1 d2; touch d1/x d1/y d2/z; for d in d*; do if [ -d $d ]; then echo "$d: $(ls $d | wc -l)"; fi; done; walk() { local e; for e in "$1"/*; do if [ -d "$e" ]; then echo "D $e"; walk "$e"; elif [ -f "$e" ]; then echo "F $e"; fi; done; }; walk .
#### menu
while true; do read x || break; case "$x" in one*) echo first;; 12) echo twelve;; *) echo other;; esac; done; echo "last=$x"
#### stdin
cat; echo "[eof]"; read x; echo $?
#### subshellfd
{ echo out; echo err >&2; } 2>e | cat; cat e; ls nofile 2>&1 >/dev/null | wc -l; (ls nofile || echo failed) 2>/dev/null; f() { echo in f; } > ff; f; cat ff; for i in 1 2 3; do echo $i; done > loop; cat loop; while read a; do echo "<$a>"; done < loop; if true; then echo q; fi > z; cat z; : > z; wc -c z; echo a >| z; cat z; cat < z > zz; cat zz
#### andor
[ -d x ] && echo dir || echo nodir; mkdir x; [ -d x ] && echo dir || echo nodir; test -f script.sh; echo $?; x=5; [ $x -ge 0 ] && [ $x -le 9 ] && echo digit; [ $x -lt 0 ] || [ $x -gt 9 ] || echo in; ((x*=5, y++)); echo $x $y; if ((x>20)); then echo big; fi; [[ 10 -gt 9 ]] && [[ 10 < 9 ]] && echo strcmp
#### braces
echo {020..080..10}; echo {A..D}{1..5}; echo {10..1..3}; echo {a,{b,c}}d; echo x{,y}; echo {1..3; echo "{a,b}"; echo {a}; x=3; echo {1..$x}; echo pre{1,2}post; mkdir -p dir{1..3}/sub; ls -d dir*/sub
#### select
time true 2>/dev/null; echo ok; shopt -s nullglob 2>/dev/null; echo x; test "$x" ; echo $?; [ "$undefined" = "" ] && echo empty; [ -v x ]; echo $?
#### exam1 args:dir|txt
[ $# -ne 2 ] && { echo "Usage: $0 dir ext"; exit 1; }; mkdir "$1"; touch $1/a.$2 $1/b.$2; cnt=0; for f in "$1"/*."$2"; do [ -f "$f" ] && ((cnt++)); done; echo $cnt; if [ $cnt -gt 1 ]; then exit 0; else exit 5; fi
#### exam2 args:3|4|x
sum=0; while [ $# -gt 0 ]; do case $1 in *[!0-9]*) echo "not a number: $1" >&2;; *) sum=`expr $sum + $1`;; esac; shift; done; echo "sum=$sum"
#### multiline
function max() {
  local m=$1
  for x in "$@"
  do
    if [ "$x" -gt "$m" ]
    then
      m=$x
    fi
  done
  echo $m
}
r=$(max 3 9 2)
echo "max is $r"
case "$r" in
  9)
    echo nine
    ;;
  *) echo ? ;;
esac
until [ $r -le 5 ]
do
  (( r -= 2 ))
done
echo $r
[ "$r" = 5 ] ||
  echo no
x=$( if true; then
  echo "nested (paren)"
fi )
echo $x
#### errors2
x = 5; $undefined; "a b"; echo ${x y}; echo hi
#### errors3
if [ 1 = 1 ]
then echo ok
else
fi
#### errors4
echo hi; ) 
#### errors5
for i in 1 2 3
  echo $i
done
#### errors6
f() { echo a }
f
#### bg
f() { sleep 0.$1; echo $1; }; for i in 3 1 2; do f $i & done; wait; echo done; (sleep 0.1; echo late) & echo early; wait; echo a & wait $!; sleep 0.1 & P=$!; wait $P && echo "ok"; { sleep 0.1; exit 7; } & wait %1; echo $?; wait 1; echo $?
#### trap2
trap 'echo int; exit 9' INT; trap '' TERM; kill -TERM $$; echo alive; kill -INT $$; echo no
#### trap3
f() { trap 'echo child term; exit 3' TERM; while :; do sleep 0.05; done; }; f & sleep 0.2; kill $!; wait $!; echo $?; trap 'echo again' USR1; for i in 1 2; do kill -s USR1 $$; done; trap -p USR1
#### sigpipe
seq 100000 | head -1; echo ${PIPESTATUS[0]}
#### exec
exec 3<script.sh; read -u3 l; echo "$l" | cut -c1-4; exec 3<&-; (exec echo replaced; echo no); exec > out; echo hidden; exec >&2; cat out; exec nosuch; echo never
#### assign
a=1 b=$a; echo $b; a+=2; echo $a; a=$((a+=1)); echo $a; x=(1 2); x[5]=9; x+=(3); echo ${!x[*]}; y="${x[*]}"; echo $y; c=`echo a; echo b`; echo "$c"; d=~/z; echo ${d##*/}; e=*; echo "$e"; unset a[0]; s='a;b|c&d'; echo $s; v="x=1"; $v; echo $?; eval "$v"; echo $x; declare -a q; q[1]=z; echo ${#q[*]}; echo "${x[@]:1:2}"; echo ${x[@]#1}; readarray -t L < script.sh; echo ${#L[@]}
#### returnpipe
f() { ls nofile; return 2; }; f 2>/dev/null; echo $?; f 2>/dev/null | cat; echo $? ${PIPESTATUS[0]}; if f 2>/dev/null; then echo y; else echo "n $?"; fi; x=$(f 2>/dev/null) || echo "fail $?"; local_test() { local r=$(false); echo $?; }; local_test
#### nestquote
f="my file.txt"; touch "$f"; ls "$f"; for x in $(ls); do echo "[$x]"; done; for x in "$(ls)"; do echo "[$x]"; done; ls -1 | while read -r x; do echo "{$x}"; done; [ -f "$f" ] && echo exists; set -- "$f"; ls "$@"; cp "$f" b; [ -f $f ] ; echo $?
#### case2
for w in a1 Ab _x 9z "" "a b" '*' 'a|b'; do case "$w" in [[:upper:]]*) echo U;; [[:lower:]][0-9]) echo l0;; [_9]*) echo _9;; "*") echo star;; *" "*) echo space;; "") echo e;; *\|*) echo bar;; *) echo -;; esac; done; case x in x) echo 1;;& *) echo 2;; esac; case x in x) echo 1;& y) echo 2;; esac
#### pf
printf "|%10s|%-10s|%.2s|\n" abc abc abc; printf "%5.1f|%e|%g|%g\n" 2.25 1234.5 0.0001 1e10; printf "%03d %+d % d\n" 7 7 7; printf '%s\n' "$@"; printf -- "-x\n"; printf "a\n" b c; printf "%s %s\n" a; printf "%c%c\n" xyz w; printf "\x41\101\n"; printf "%d%%\n" 50; printf "%i\n" 3; printf "%u\n" -1; printf "%s"; printf "%y\n" 3
#### fifo
mkfifo p; ls -l p | cut -c1-10; cat < p > got & echo "through p" > p; wait; cat got; [ -p p ] && echo pipe
(echo a; echo b) > p & while read x; do echo "<$x>"; done < p; wait
#### umask1
umask; umask -S; umask 027; umask; touch a; mkdir d; echo x > b; cp b c; stat -c "%a %n" a b c d; (umask 077; touch e; stat -c %a e); umask; umask g+w; umask; umask u=rwx,g=,o=; umask; umask 999; umask zz; echo $?
#### chmodcopy
touch f; chmod 754 f; chmod g=u f; stat -c %a f; chmod o=g f; stat -c %a f; chmod u-g f; stat -c %a f; chmod 640 f; chmod o+g f; stat -c %a f; chmod a=u f; stat -c %a f; chmod g=o,u+x f; stat -c %a f
#### sortkeys
printf 'b 3 x\na 10 y\nc 3 a\na 2 z\nd\n' > f; sort -k2,2n f; echo -; sort -k2,2nr -k1,1 f; echo -; sort -k1,1 -k2,2nr f; echo -; sort -k2 f; echo -; sort -r -k1,1 f; echo -; sort -rn -k2,2 -k3 f; echo -; printf 'x:9:b\ny:10:a\nz:9:a\n' > g; sort -t: -k2,2n -k3,3r g; echo -; sort -t: -k3,3 -k1,1r g; sort -k1.2,1.3n <<< $'a12\nb3\nc25'; sort -u -k1,1 f; sort -c -k1,1 f; echo $?
