# Veri Yapıları: etkileşimli ders çalışma sitesi

BİL 212 dersinin 22 konusu, Türkçe ve İngilizce. Her yapının işlemleri resimde ve yanındaki Java kodunda aynı anda, adım adım
izlenir; “Kendim yapayım” açılınca sıradaki yeri okuyan gösterir. Ders slaytları, laboratuvar ve sınav kâğıtları depoda ve
sitede yoktur; anlatım, program ve ödevler yeniden yazılmıştır.

| Sayfa | İçerik |
|---|---|
| 1–5. konular | diziler, tek ve çift bağlı listeler, algoritma çözümlemesi, özyineleme |
| 6–8. konular | yığıtlar, kuyruklar, listeler ve yineleyiciler |
| 9–11. konular | ağaçlar, öncelikli kuyruklar, heap |
| 12–14. konular | hash tabloları, kümeler, atlama listeleri |
| 15–19. konular | ikili arama, AVL, (2,4), kırmızı–siyah ve B ağaçları |
| 20–22. konular | trie'ler ve Huffman, çizgeler, DFS ve BFS |
| Alıştırma | soru üreteci, dokuz programlama ödevi, süreli iki deneme sınavı, yapı ve kod atölyeleri |
| Başvuru | maliyet kâğıdı, sözlük |

## Files

```
site/data-structures/
  <page>.html, <page>.en.html   the pages
  js/nav.js                     every page in reading order
  js/lib/                       no drawing here: what an operation does, step by step
    record      a step: picture, sentence, line of the code, place looked at, counters
    linear      array, growing array, linked lists, stack, queue
    trees       heap, search tree, AVL tree, red-black tree
    maps        hash tables, skip list, B-tree, trie
    algos       sorts, scans with a stack, recursion traces, traversals, merging
    graphs, text, costs, twin   graph searches; tries and Huffman; measured costs; red-black ↔ (2,4)
  js/tools/                     what a page shows; loaded when a <div data-widget="name"> comes into view (js/widgets.js)
    stage       moves the nodes of one step to their places in the next
    structure   one structure with its operations, code and “let me do it”
  js/drill-data.js              question generators; the answers come from the models or from running a program
  js/mock-data.js, js/glossary-data.js
courses/data-structures/test/   tests; journeys.mjs: walk-throughs in a browser
```

Java programs on the pages: see [the Java course](../java/README.md#programs-on-a-page).

## A structure on a page

```html
<div data-widget="structure" data-kind="btree" data-set="order=5" data-title="…"></div>
```

`data-kind`: a name in `js/lib/structures.js`. `data-ops="add,find"` keeps to some operations, `data-start="5,9,7"` sets the
first contents, `data-choose` lets the reader pick the structure.

A new structure is an object with its name, first contents, operations, its class in Java, and a model with `view` and `run`.
A comment such as `//@left` names a line of the Java; a step recorded with that name highlights it. The tests give both the
model and the Java the same random operations and compare the contents after each.
