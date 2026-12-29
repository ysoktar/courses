// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a topic; exam: the exam a topic belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, sınavların kapsamı ve siteyle nasıl çalışılacağı.", "Overview", "A map of the course, what the exams cover and how to study with this site."),
    page("lab", "Araçlar", "Bütün etkileşimli araçlar tek sayfada.", "Tools", "All the interactive tools on one page."),
  ] },
  { part: "Giriş", part_en: "Introduction", short: "1–2", items: [
    topic(1, M, "what-is-ml", "Makine öğrenmesi nedir?", "Kuralları elle yazmak yerine örneklerden çıkarmak ve bunun ne zaman işe yaradığı.", "What is machine learning?", "Getting rules from examples instead of writing them by hand, and when that helps."),
    topic(2, M, "learning-types", "Öğrenme türleri", "Gözetimli, gözetimsiz ve pekiştirmeli öğrenme; sınıflandırma ve regresyon.", "Types of learning", "Supervised, unsupervised and reinforcement learning; classification and regression."),
  ] },
  { part: "Kavram öğrenme", part_en: "Concept learning", short: "3–4", items: [
    topic(3, M, "find-s", "Hipotezler ve Find-S", "Evet/hayır örneklerinden bir kuralı en özelden başlayarak genişletmek.", "Hypotheses and Find-S", "Widening a rule from yes/no examples, starting with the most specific one."),
    topic(4, M, "version-space", "Sürüm uzayı", "Örneklerle çelişmeyen bütün kuralları iki sınırla tutmak: Candidate Elimination.", "The version space", "Keeping all rules that agree with the examples between two borders: Candidate Elimination."),
  ] },
  { part: "Veri ve öznitelikler", part_en: "Data and features", short: "5–7", items: [
    topic(5, M, "data-types", "Veri türleri ve kodlama", "Sayısal, sıralı ve sırasız veri; one-hot kodlama ne zaman gerekir?", "Data types and encoding", "Numerical, ordinal and nominal data; when one-hot encoding is needed."),
    topic(6, M, "scaling", "Öznitelik ölçekleme", "Min-max, kırpma, z-skoru ve logaritma; test verisine ne uygulanır?", "Feature scaling", "Min-max, clipping, z-score and logarithm; what to apply to the test data."),
    topic(7, M, "pca", "Boyut azaltma ve PCA", "Öznitelik seçme, öznitelik çıkarma, boyut laneti ve temel bileşenler.", "Dimensionality reduction and PCA", "Feature selection, feature extraction, the curse of dimensionality and principal components."),
  ] },
  { part: "Değerlendirme", part_en: "Evaluation", short: "8–11", items: [
    topic(8, M, "validation", "Eğitim, doğrulama ve test", "Veriyi üçe bölmenin nedeni ve K katlı çapraz doğrulama.", "Training, validation and test", "Why data is split in three, and K-fold cross-validation."),
    topic(9, M, "confusion-matrix", "Karmaşıklık matrisi", "Doğruluk, hassasiyet, geri çağırma ve F1.", "The confusion matrix", "Accuracy, precision, recall and F1."),
    topic(10, M, "roc", "Eşik, ROC ve AUC", "Eşiği değiştirince ne kazanır, ne kaybederiz?", "Threshold, ROC and AUC", "What is gained and what is lost when the threshold moves."),
    topic(11, M, "lift", "Puanlama ve kaldıraç", "Müşterileri sıralamak ve kaç kişiye ulaşılacağına karar vermek.", "Scoring and lift", "Ranking customers and deciding how many to contact."),
  ] },
  { part: "Gözetimli öğrenme", part_en: "Supervised learning", short: "12–13", items: [
    topic(12, M, "knn", "K en yakın komşu", "Yeni bir örneği, ona en çok benzeyen eski örneklere sormak.", "K-nearest neighbours", "Asking the old examples that look most like the new one."),
    topic(13, M, "bias-variance", "Yanlılık, varyans ve aşırı öğrenme", "Fazla basit ve fazla esnek modeller; genelleme ve model seçimi.", "Bias, variance and overfitting", "Models that are too simple or too flexible; generalization and model selection."),
  ] },
  { part: "Ağaçlar ve topluluklar", part_en: "Trees and ensembles", short: "14–19", items: [
    topic(14, M, "entropy", "Entropi, Gini ve bilgi kazancı", "Bir sorunun belirsizliği ne kadar azalttığını ölçmek.", "Entropy, Gini and information gain", "Measuring how much a question reduces uncertainty."),
    topic(15, M, "decision-trees", "Karar ağacı kurmak", "Kökten yaprağa bölmek; sayısal eşikler ve regresyon ağaçları.", "Building a decision tree", "Splitting from the root to the leaves; numeric thresholds and regression trees."),
    topic(16, M, "pruning", "Budama", "Ağacın gürültüyü ezberlemesini erken durarak ya da budayarak önlemek.", "Pruning", "Keeping a tree from memorizing noise by stopping early or cutting back."),
    topic(17, M, "bagging", "Bagging", "Aynı veriden farklı örneklemler çekip modellerin oyunu birleştirmek.", "Bagging", "Drawing different samples from the same data and combining the votes."),
    topic(18, M, "random-forest", "Rastgele orman", "Ağaçları birbirine daha az benzetmek için her bölmede az sayıda öznitelik.", "Random forest", "Fewer features at each split, so that the trees resemble each other less."),
    topic(19, M, "boosting", "Boosting", "Zayıf modelleri sırayla eğitip her birine öncekinin hatalarını göstermek.", "Boosting", "Training weak models in sequence, each on the mistakes of the last."),
  ] },
  { part: "Doğrusal modeller", part_en: "Linear models", short: "20–23", items: [
    topic(20, M, "linear-regression", "Doğrusal regresyon", "Noktalara en iyi uyan doğru; MAE, MSE, RMSE, MAPE ve R².", "Linear regression", "The line that fits the points best; MAE, MSE, RMSE, MAPE and R²."),
    topic(21, M, "logistic-regression", "Lojistik regresyon", "Doğrusal bir toplamı sigmoid ile olasılığa çevirmek; çapraz entropi kaybı.", "Logistic regression", "Turning a linear sum into a probability with the sigmoid; cross-entropy loss."),
    topic(22, M, "gradient-descent", "Gradyan inişi", "Kaybı küçük adımlarla azaltmak; öğrenme oranı, batch, SGD ve mini-batch.", "Gradient descent", "Lowering the loss in small steps; learning rate, batch, SGD and mini-batch."),
    topic(23, M, "perceptron", "Perceptron", "Yanlış yaptıkça ağırlıklarını düzelten tek nöron ve sınırları.", "The perceptron", "One neuron that corrects its weights at each mistake, and its limits."),
  ] },
  { part: "Yapay sinir ağları", part_en: "Neural networks", short: "24–27", items: [
    topic(24, F, "mlp", "Çok katmanlı ağlar ve aktivasyonlar", "Katmanlar, tanh, ReLU ve softmax: hangisi nerede kullanılır?", "Multilayer networks and activations", "Layers, tanh, ReLU and softmax: which one goes where."),
    topic(25, F, "mlp-design", "Elle ağ tasarlamak", "Mantık ifadelerini ve düzlemdeki bölgeleri nöronlarla kurmak.", "Designing a network by hand", "Building logical expressions and regions of the plane from neurons."),
    topic(26, F, "backpropagation", "Geri yayılım", "Zincir kuralıyla hatayı çıkıştan girişe taşımak.", "Backpropagation", "Carrying the error from the output to the input with the chain rule."),
    topic(27, F, "training", "Ağı eğitmek", "Kaybolan gradyan, erken durdurma, dropout, batch normalization, eniyileyiciler.", "Training a network", "Vanishing gradients, early stopping, dropout, batch normalization, optimizers."),
  ] },
  { part: "Evrişimli ağlar", part_en: "Convolutional networks", short: "28–31", items: [
    topic(28, F, "convolution", "Evrişim ve filtreler", "Bir filtreyi sinyalin ve görüntünün üzerinde kaydırmak; dolgu ve adım.", "Convolution and filters", "Sliding a filter over a signal and an image; padding and stride."),
    topic(29, F, "cnn", "CNN mimarisi", "Evrişim, ReLU, havuzlama ve tam bağlı katman; boyut ve parametre hesabı.", "CNN architecture", "Convolution, ReLU, pooling and dense layers; sizes and parameter counts."),
    topic(30, F, "vision", "Aktarımlı öğrenme ve görüntü görevleri", "Hazır ağı yeni işe uyarlamak; nesne bulma ve bölütleme.", "Transfer learning and vision tasks", "Reusing a trained network; detection and segmentation."),
    topic(31, F, "video", "Video sınıflandırma", "Hareketi yakalamak: 3B CNN, iki kollu ağ, CNN + RNN ve optik akış.", "Video classification", "Capturing motion: 3D CNNs, two-stream networks, CNN + RNN and optical flow."),
  ] },
  { part: "Diziler ve metin", part_en: "Sequences and text", short: "32–35", items: [
    topic(32, F, "rnn", "Yinelemeli ağlar", "Gizli durum, zamanda geri yayılım ve patlayan gradyanı kırpmak.", "Recurrent networks", "The hidden state, backpropagation through time and clipping exploding gradients."),
    topic(33, F, "lstm", "LSTM ve GRU", "Neyin unutulacağını, neyin saklanacağını öğrenen kapılar.", "LSTM and GRU", "Gates that learn what to forget and what to keep."),
    topic(34, F, "attention", "Dikkat mekanizması", "Her adımda girişin hangi parçasına bakılacağını öğrenmek.", "Attention", "Learning which part of the input to look at in each step."),
    topic(35, F, "word-embeddings", "Kelime gömmeleri", "Kelimeleri anlamca yakın olanlar yakın duracak biçimde vektöre çevirmek; Word2Vec.", "Word embeddings", "Turning words into vectors so that similar meanings lie close; Word2Vec."),
  ] },
  { part: "Pekiştirmeli öğrenme", part_en: "Reinforcement learning", short: "36–39", items: [
    topic(36, F, "rl-basics", "Ajan, ödül ve politika", "Etiket yerine ödülden öğrenmek; değer fonksiyonu ve model.", "Agent, reward and policy", "Learning from rewards instead of labels; value functions and models."),
    topic(37, F, "td-learning", "Değerleri deneyimden öğrenmek", "Doğrudan değerlendirme, Monte Carlo ve zamansal fark (TD).", "Learning values from experience", "Direct evaluation, Monte Carlo and temporal differences (TD)."),
    topic(38, F, "q-learning", "Q-öğrenme ve keşif", "Eylemlerin değerini öğrenmek; keşfetmek mi, bildiğini kullanmak mı?", "Q-learning and exploration", "Learning the value of actions; whether to explore or to use what is known."),
    topic(39, F, "deep-rl", "Büyük durum uzayları ve DQN", "Tablo yerine öznitelik ya da sinir ağı; Double DQN ve ödül hilesi.", "Large state spaces and DQN", "Features or a neural network instead of a table; Double DQN and reward hacking."),
  ] },
  { part: "Gözetimsiz öğrenme", part_en: "Unsupervised learning", short: "40–44", items: [
    topic(40, F, "k-means", "K-ortalamalar", "Noktaları en yakın merkeze bağlayıp merkezleri yenilemek.", "K-means", "Joining points to the nearest centre and moving the centres."),
    topic(41, F, "choosing-k", "K seçimi ve K-ortalamaların sınırları", "Dirsek yöntemi, siluet, başlangıç, aykırı değerler ve yumuşak atama.", "Choosing K and the limits of K-means", "The elbow, the silhouette, starting points, outliers and soft assignments."),
    topic(42, F, "hierarchical", "Hiyerarşik kümeleme", "Tekil, tam ve ortalama bağlantı; dendrogram çizmek ve kesmek.", "Hierarchical clustering", "Single, complete and average linkage; drawing and cutting a dendrogram."),
    topic(43, F, "distances", "Uzaklık ve benzerlik", "Öklid, kosinüs, eşleşme oranı ve Jaccard: hangi veri için hangisi?", "Distance and similarity", "Euclidean, cosine, simple matching and Jaccard: which one for which data."),
    topic(44, F, "autoencoders", "Otokodlayıcılar", "Girdiyi daraltıp yeniden kurmak: sıkıştırma, gürültü giderme, anomali.", "Autoencoders", "Squeezing the input and rebuilding it: compression, denoising, anomalies."),
  ] },
  { part: "SVM ve RBF", part_en: "SVM and RBF", short: "45–49", items: [
    topic(45, F, "svm", "En geniş marjinli ayırıcı", "Sınıfları ayıran doğrular içinden en yakın noktalara en uzak olanı.", "The widest margin", "Of all lines that separate the classes, the one farthest from the nearest points."),
    topic(46, F, "soft-margin", "Yumuşak marjin ve C", "Birkaç hataya izin vermek: gevşeklik değişkenleri ve C'nin etkisi.", "Soft margin and C", "Allowing a few mistakes: slack variables and the effect of C."),
    topic(47, F, "kernels", "Çekirdek hilesi", "Yüksek boyuta geçmeden oradaki iç çarpımı hesaplamak.", "The kernel trick", "Computing dot products in a high-dimensional space without going there."),
    topic(48, F, "vc-dimension", "VC boyutu", "Bir model sınıfının gücünü, parçalayabildiği nokta sayısıyla ölçmek.", "VC dimension", "Measuring the power of a model class by the points it can shatter."),
    topic(49, F, "rbf", "RBF ağları", "Bir fonksiyonu yerel tepeciklerin toplamıyla kurmak; MLP ve SVM ile farkı.", "RBF networks", "Building a function from local bumps; how it differs from MLP and SVM."),
  ] },
  { part: "Sınava hazırlık", part_en: "Exam practice", items: [
    page("problems-midterm", "Ara sınav problemleri", "Açık uçlu sorular ve hesap soruları, adım adım çözümleriyle.", "Midterm problems", "Open questions and calculations with step-by-step solutions."),
    page("problems-final", "Final problemleri", "Ağ tasarımı, evrişim, kümeleme ve kavram soruları, çözümleriyle.", "Final problems", "Network design, convolution, clustering and concept questions with solutions."),
    page("hyperparameters", "Hiperparametre tablosu", "“Şu artarsa yanlılık, varyans ve aşırı öğrenme ne olur?” sorusunun gerekçeli cevapları.", "Hyperparameter table", "What happens to bias, variance and overfitting when a setting grows, with reasons."),
    page("drill", "Alıştırma üreteci", "Her konudan, her seferinde yeni sayılarla soru ve çözümü.", "Practice generator", "Questions on every topic with new numbers each time, and their solutions."),
    page("mock-exams", "Deneme sınavları", "Süreli bir ara sınav ve bir final denemesi.", "Mock exams", "A timed midterm and a timed final."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("formulas", "Formül kâğıdı", "Bütün formüller, sembollerin anlamı ve küçük log₂ tablosuyla.", "Formula sheet", "All formulas with the meaning of their symbols and a small table of log₂."),
    page("glossary", "Terimler sözlüğü", "İngilizce ve Türkçe terimler, kısa tanımlarıyla.", "Glossary", "English and Turkish terms with short definitions."),
  ] },
];
