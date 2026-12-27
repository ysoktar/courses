// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// week: the week of the term a page belongs to.
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    { id: "index", title: "Genel bakış", desc: "Dersin akışı, dönem boyunca ve sınavdan önce nasıl çalışılacağı, sitenin kullanımı.", title_en: "Overview", desc_en: "How the course flows, how to study during the term and before exams, how to use this site." },
    { id: "on-bilgi", title: "Matematik ön bilgisi", desc: "Semboller, log ve üstel, vektör ve iç çarpım, türev ve zincir kuralı, olasılık: elle hesap püf noktalarıyla.", title_en: "Maths background", desc_en: "Symbols, logs and exponentials, vectors and dot products, derivatives and the chain rule, probability: with tricks for working by hand." },
    { id: "sozluk", title: "Terim ve formül sözlüğü", desc: "Bütün terimler sade Türkçeyle, formüller sembol sembol, aranabilir.", title_en: "Glossary of terms and formulas", desc_en: "Every term in plain words, every formula symbol by symbol, searchable." },
  ] },
  { part: "Konular", part_en: "Topics", short: "H1–12", short_en: "W1–12", items: [
    { id: "w1-intro", week: 1, title: "Giriş ve temel kavramlar", desc: "T/E/P, öğrenme türleri, hipotez uzayı, Find-S, ezber ve genelleme.", title_en: "Introduction and basic concepts", desc_en: "T/E/P, types of learning, hypothesis space, Find-S, memorising versus generalizing." },
    { id: "w2-data", week: 2, title: "Veri, öznitelik, değerlendirme", desc: "Kodlama, ölçekleme, PCA, CV, karmaşıklık matrisi, ROC-AUC, regresyon ölçütleri.", title_en: "Data, features, evaluation", desc_en: "Encoding, scaling, PCA, CV, confusion matrix, ROC-AUC, regression metrics." },
    { id: "w3-knn", week: 3, title: "kNN ve model seçimi", desc: "Kayıp ve risk, kNN, yanlılık-varyans, düzenlileştirme, veri sızıntısı.", title_en: "kNN and model selection", desc_en: "Loss and risk, kNN, bias-variance, regularization, data leakage." },
    { id: "w4-linear", week: 4, title: "Doğrusal modeller", desc: "En küçük kareler, gradyan inişi, lojistik regresyon, perceptron, softmax.", title_en: "Linear models", desc_en: "Least squares, gradient descent, logistic regression, perceptron, softmax." },
    { id: "w5-trees", week: 5, title: "Karar ağaçları", desc: "Entropi, bilgi kazancı (ID3), kazanç oranı, Gini, sürekli eşik, budama.", title_en: "Decision trees", desc_en: "Entropy, information gain (ID3), gain ratio, Gini, continuous thresholds, pruning." },
    { id: "w6-ensembles", week: 6, title: "Topluluk yöntemleri", desc: "Bagging, OOB, rastgele orman, AdaBoost, gradyan artırma, stacking.", title_en: "Ensemble methods", desc_en: "Bagging, OOB, random forest, AdaBoost, gradient boosting, stacking." },
    { id: "w7-svm", week: 7, title: "Destek vektör makineleri", desc: "Marj, destek vektörleri, elle w ve b, yumuşak marj ve C, çekirdekler.", title_en: "Support vector machines", desc_en: "Margin, support vectors, w and b by hand, soft margin and C, kernels." },
    { id: "w8-nn", week: 8, title: "Yapay sinir ağları", desc: "XOR, etkinleştirmeler, MLP tasarımı (Boole, bölge), ileri/geri yayılım, Adam.", title_en: "Neural networks", desc_en: "XOR, activations, MLP design (Boolean, region), forward and backward propagation, Adam." },
    { id: "w9-cnn", week: 9, title: "Derin öğrenme ve CNN", desc: "Eğitim püf noktaları, evrişim hesabı, çıktı boyutu ve parametre sayısı.", title_en: "Deep learning and CNNs", desc_en: "Training tricks, computing a convolution, output size and parameter count." },
    { id: "w10-seq", week: 10, title: "Diziler, dikkat, Transformer", desc: "RNN, LSTM ve GRU, elle dikkat hesabı, Transformer, gömmeler ve kosinüs, Word2Vec, LLM.", title_en: "Sequences, attention, Transformer", desc_en: "RNN, LSTM and GRU, attention by hand, Transformer, embeddings and cosine, Word2Vec, LLMs." },
    { id: "w11-unsup", week: 11, title: "Gözetimsiz öğrenme, Naive Bayes", desc: "k-ortalamalar elle, dendrogram, siluet, DBSCAN, GMM/EM, otokodlayıcı, Naive Bayes, anomali tespiti.", title_en: "Unsupervised learning, Naive Bayes", desc_en: "k-means by hand, dendrogram, silhouette, DBSCAN, GMM/EM, autoencoder, Naive Bayes, anomaly detection." },
    { id: "w12-rl", week: 12, title: "Pekiştirmeli öğrenme", desc: "MDP, değer yinelemesi, Q-öğrenme, ε-greedy, TD ve Monte Carlo, DQN; adillik ve MLOps.", title_en: "Reinforcement learning", desc_en: "MDP, value iteration, Q-learning, ε-greedy, TD and Monte Carlo, DQN; fairness and MLOps." },
  ] },
  { part: "Alıştırma ve başvuru", part_en: "Practice and reference", items: [
    { id: "drill", title: "Alıştırma üreteci", desc: "Bütün haftaların hesap kalıplarından sınırsız rastgele soru, cevap denetimi ve adım adım çözüm.", title_en: "Practice generator", desc_en: "Unlimited random questions from every week's calculation patterns, with answer checking and step-by-step solutions." },
    { id: "soru-bankasi", title: "Soru bankası", desc: "Beş türde numaralı sorular: hesap adımı, tablo ve kod okuma, terim, sıralama ve eşleştirme, boşluk doldurma.", title_en: "Question bank", desc_en: "Numbered questions of five kinds: calculation steps, reading tables and code, terms, ordering and matching, fill in the blanks." },
    { id: "hyper", title: "Hiperparametre tablosu", desc: "“X artarsa yanlılık, varyans ve aşırı uyum ne olur?” tablosu, alıştırmalı.", title_en: "Hyperparameter table", desc_en: "The “if X increases, what happens to bias, variance and overfitting?” table, with practice." },
    { id: "cheatsheet", title: "Formül kâğıdı", desc: "Bütün formüller, log₂ ve eˣ tabloları, Türkçe–İngilizce terimler; yazdırılabilir.", title_en: "Formula sheet", desc_en: "Every formula, log₂ and eˣ tables, Turkish–English terms; printable." },
  ] },
  { part: "Sınavlar", part_en: "Exams", items: [
    { id: "exam-midterm", title: "Ara sınav", desc: "Kâğıdın biçimi, sık hatalar, cevaplı kısa sorular ve örnek sınavın adım adım çözümü.", title_en: "Midterm", desc_en: "Format of the paper, common mistakes, short questions with answers and the sample exam solved step by step." },
    { id: "exam-final", title: "Final", desc: "Kâğıdın biçimi, elle çözülecek kalıplar, çözümlü örnek final ve sayaçlı, tam uzunlukta deneme.", title_en: "Final", desc_en: "Format of the paper, hand-computed patterns, the solved sample final and a full-length practice paper with a timer." },
  ] },
];
