// Directories that several exercises and terminals start from: name → a script run in the home directory.
export const SETUPS = {
  // a tree to practise paths on; the shell stands in lab/red
  lab: `mkdir -p lab/blue/deep/er lab/red/old lab/red/new/draft lab/green
printf 'first line\\nSecond Line 2\\n' > lab/readme; printf 'alpha\\nbeta 7\\n' > lab/blue/a1; printf 'x1 y2\\n' > lab/blue/b22; echo deep > lab/blue/deep/c333.txt; echo deeper > lab/blue/deep/er/d4
echo old1 > lab/red/old/log1; echo old2 > lab/red/old/log22; echo old3 > lab/red/old/notes; echo r > lab/red/report; printf 'n1\\n' > lab/red/new/n1.txt; printf 'dr\\n' > lab/red/new/draft/v2.txt; printf 'g\\n' > lab/green/leaf.c; printf 'int x;\\n' > lab/green/tree.h
dirPath="$HOME/lab/blue"; filePath="$HOME/lab/red/old/log1"; textPath="$HOME/lab/readme"
cd lab/red`,
  // words to search with regular expressions
  words: `cat > words.txt <<'END'
Ankara 06100 high_way
cat cut coat c0t ct
Highest highland Highway66
a_b_c snake_case x__y
tel: 0312-292-4000 ext 7
C99 C11 c++ 3.14 .5
AAA aBBBa abab ababab
the end
END`,
  marks: `cat > marks.txt <<'END'
ayse 85 90
mehmet 40 55
zeynep 70 72
can 100 95
elif 55 35
END`,
};
