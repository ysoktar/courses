// The course's site map: every page in reading order. Used by the menu, the search, the hub page, the build and the tests.
// num: the number of a lesson; exam: the exam a lesson belongs to.
const M = "midterm", F = "final";
const topic = (num, exam, id, title, desc, title_en, desc_en) => ({ id, num, exam, title, desc, title_en, desc_en }), page = (id, title, desc, title_en, desc_en) => ({ id, title, desc, title_en, desc_en });
export const NAV = [
  { part: "Başlangıç", part_en: "Getting started", items: [
    page("index", "Genel bakış", "Dersin haritası, nasıl çalışılacağı ve sınavların kapsamı.", "Overview", "A map of the course, how to study it and what the exams cover."),
    page("lab", "Yöntem atölyesi", "Kendi ağacınızı, oyununuzu, cümlelerinizi ya da verinizi yazın; yöntem adım adım çalışsın.", "Method workshop", "Type your own tree, game, sentences or data and watch the method work step by step."),
  ] },
  { part: "Akıllı aracılar", part_en: "Intelligent agents", short: "1–3", items: [
    topic(1, M, "intro", "Yapay zekâ nedir?", "Düşünmek mi davranmak mı, insan gibi mi akılcı mı; Turing deneyi ve kısa tarih.", "What is artificial intelligence?", "Thinking or acting, like people or rationally; the Turing test and a short history."),
    topic(2, M, "agents", "Aracı ve çevresi", "Algı, eylem, akılcılık; PEAS ve çevrenin altı özelliği.", "Agents and environments", "Percepts, actions, rationality; PEAS and six properties of an environment."),
    topic(3, M, "agent-types", "Aracı programları", "Tablodan hizmet tabanlı aracıya beş tasarım; öğrenen aracı.", "Agent programs", "Five designs from a table to a utility-based agent; the learning agent."),
  ] },
  { part: "Arama", part_en: "Search", short: "4–10", items: [
    topic(4, M, "state-spaces", "Bir işi arama problemi yapmak", "Durum, eylem, geçiş, amaç, maliyet; durum uzayının büyüklüğü.", "Turning a task into a search problem", "States, actions, transitions, goal, cost; the size of a state space."),
    topic(5, M, "uninformed", "Genişlik, derinlik, eşit masraf", "Sınır listesi hangi sırayla boşalırsa arama o adı alır.", "Breadth, depth, uniform cost", "The order in which the frontier is emptied gives a search its name."),
    topic(6, M, "deepening", "Yinelemeli derinleşme ve tekrarlar", "Derinlik sınırı, iki yönlü arama ve görülen durumları tutmak.", "Iterative deepening and repeats", "Depth limits, searching from both ends, and remembering seen states."),
    topic(7, M, "astar", "Sezgisel arama ve A*", "Açgözlü arama yalnız ileriye bakar; A* geçmişi de sayar.", "Heuristic search and A*", "Greedy search only looks ahead; A* counts the past as well."),
    topic(8, M, "heuristics", "İyi sezgisel bulmak", "Kabul edilebilir, tutarlı, baskın; kuralları gevşeterek sezgisel üretmek.", "Finding a good heuristic", "Admissible, consistent, dominant; making heuristics by relaxing the rules."),
    topic(9, M, "local-search", "Yerel arama", "Yol değil sonuç önemliyse: tepe tırmanma, benzetimli tavlama, ışın araması.", "Local search", "When the result matters and not the path: hill climbing, simulated annealing, beams."),
    topic(10, M, "genetic", "Genetik algoritmalar", "Kodlama, uygunluk, seçim, çaprazlama, mutasyon; gezgin satıcıda çaprazlama.", "Genetic algorithms", "Encoding, fitness, selection, crossover, mutation; crossover for a travelling salesman."),
  ] },
  { part: "Kısıtlar ve oyunlar", part_en: "Constraints and games", short: "11–15", items: [
    topic(11, M, "csp", "Kısıt sağlama problemleri", "Değişken, değer kümesi, kısıt; geri izlemeli arama.", "Constraint satisfaction problems", "Variables, domains, constraints; backtracking search."),
    topic(12, M, "propagation", "Kısıtları yaymak", "Hangi değişken, hangi değer; ileri denetim, AC-3 ve en az çatışma.", "Propagating constraints", "Which variable, which value; forward checking, AC-3 and min-conflicts."),
    topic(13, M, "minimax", "Minimax", "Sizin için en iyi, rakibin en iyi yanıtına karşı en iyi olandır.", "Minimax", "The best move for you is the best against the best reply."),
    topic(14, M, "alpha-beta", "Alfa–beta budaması", "Sonucu değiştirmeyecek dalları hiç açmamak; değerlendirme fonksiyonu.", "Alpha–beta pruning", "Never opening branches that cannot change the result; evaluation functions."),
    topic(15, M, "chance", "Şans içeren oyunlar", "Zar, beklenen değer ve expectiminimax.", "Games of chance", "Dice, expected values and expectiminimax."),
  ] },
  { part: "Mantık", part_en: "Logic", short: "16–21", items: [
    topic(16, F, "logic", "Önermeli mantık ve takip", "Bilgi tabanı, model, mantıksal takip; Wumpus mağarası.", "Propositional logic and entailment", "Knowledge bases, models, entailment; the Wumpus cave."),
    topic(17, F, "resolution", "CNF ve çözüm kuralı", "Her cümleyi yantümcelere çevirmek, sonra çelişki aramak.", "CNF and resolution", "Turning every sentence into clauses and then looking for a contradiction."),
    topic(18, F, "chaining", "İleri ve geri zincirleme", "Horn yantümceleri: veriden sonuca ya da sorudan veriye.", "Forward and backward chaining", "Horn clauses: from data to conclusions or from the question to the data."),
    topic(19, F, "first-order", "Birinci derece mantık", "Nesne, bağıntı, niceleyici; Türkçe cümleyi formüle çevirmek.", "First-order logic", "Objects, relations, quantifiers; turning a sentence into a formula."),
    topic(20, F, "clause-form", "Yantümce biçimi ve denkleştirme", "Skolem fonksiyonları, yerine koyma ve en genel denkleştirici.", "Clause form and unification", "Skolem functions, substitutions and the most general unifier."),
    topic(21, F, "first-order-resolution", "Birinci derece çözüm", "Değişkenli yantümcelerle çürütme ispatı.", "First-order resolution", "Proof by refutation with clauses that hold variables."),
  ] },
  { part: "Belirsizlik", part_en: "Uncertainty", short: "22–24", items: [
    topic(22, F, "probability", "Olasılıkla akıl yürütmek", "Birleşik dağılım, koşullama, normalleme, Bayes kuralı ve bağımsızlık.", "Reasoning with probability", "Joint distributions, conditioning, normalising, Bayes' rule and independence."),
    topic(23, F, "markov", "Markov zincirleri", "Yarın yalnız bugüne bağlı; dağılımın gidişi ve durağan dağılım.", "Markov chains", "Tomorrow depends on today only; how a distribution moves and where it settles."),
    topic(24, F, "hidden-markov", "Saklı Markov modelleri", "Görünmeyen durumu izlemek: filtreleme, düzleştirme, en olası yol.", "Hidden Markov models", "Tracking a state you cannot see: filtering, smoothing, the most likely path."),
  ] },
  { part: "Öğrenen makineler", part_en: "Machines that learn", short: "25–30", items: [
    topic(25, F, "learning", "Örneklerden genellemek", "Öğrenme türleri, eğitim ve sınama, çapraz doğrulama, aşırı öğrenme.", "Generalising from examples", "Kinds of learning, training and testing, cross-validation, overfitting."),
    topic(26, F, "decision-trees", "Karar ağaçları", "Entropi, bilgi kazanımı, durma ve budama; sayısal öznitelikler.", "Decision trees", "Entropy, information gain, stopping and pruning; numeric features."),
    topic(27, F, "simple-learners", "Naive Bayes ve en yakın komşu", "Sayarak öğrenmek ve ezberleyip benzerine bakmak; ölçekleme.", "Naive Bayes and nearest neighbours", "Learning by counting, and remembering all and asking the most similar; scaling."),
    topic(28, F, "perceptron", "Perceptron", "Yanlış yaptıkça doğruyu çevirmek; neden XOR öğrenilemez.", "The perceptron", "Turning the line at each mistake; why XOR cannot be learned."),
    topic(29, F, "networks", "Çok katmanlı ağlar", "Sigmoid, gradyan iniş, geriye yayılım ve ağın aşırı öğrenmesi.", "Multilayer networks", "The sigmoid, gradient descent, backpropagation and overfitting networks."),
    topic(30, F, "clustering", "Öbekleme ve başarım ölçüleri", "k-ortalama; karmaşıklık matrisi, ROC eğrisi ve regresyon ölçüleri.", "Clustering and measures of success", "k-means; the confusion matrix, the ROC curve and measures for regression."),
  ] },
  { part: "Bulanık ve karma sistemler", part_en: "Fuzzy and hybrid systems", short: "31–32", items: [
    topic(31, F, "fuzzy", "Bulanık mantık ve çıkarsama", "Üyelik derecesi, bulanık kurallar, Mamdani ve Sugeno.", "Fuzzy logic and inference", "Degrees of membership, fuzzy rules, Mamdani and Sugeno."),
    topic(32, F, "expert-systems", "Uzman sistemler ve yöntem seçmek", "Kural tabanı, kesinlik katsayıları; hangi işe hangi yöntem, ne zaman ikisi birden.", "Expert systems and choosing a method", "Rule bases, certainty factors; which method for which job, and when two together."),
  ] },
  { part: "Alıştırma", part_en: "Practice", items: [
    page("drill", "Alıştırma üreteci", "Arama ağaçları, budama, CNF, denkleştirme, entropi, bulanık kurallar: her seferinde yeni bir soru.", "Practice generator", "Search trees, pruning, CNF, unification, entropy, fuzzy rules: a new question every time."),
    page("problems", "Çözümlü problemler", "Sınavlardaki gibi uzun sorular; adım adım çözümleriyle.", "Worked problems", "Long questions like those in exams, with solutions step by step."),
    page("projects", "Programlama ödevleri", "Dersin yöntemlerini Java ile yazın; testler sayfada çalışır.", "Programming exercises", "Write the methods of the course in Java; the tests run in the page."),
    page("mock-exams", "Deneme sınavları", "Süreli ara sınav ve final denemesi; konu konu sonuç.", "Mock exams", "Timed midterm and final rehearsals with a result for each topic."),
  ] },
  { part: "Başvuru", part_en: "Reference", items: [
    page("cheatsheet", "Yöntem kâğıdı", "Karşılaştırma tabloları, formüller ve algoritmalar tek yerde.", "Method sheet", "Comparisons, formulas and algorithms in one place."),
    page("glossary", "Sözlük", "Dersin terimleri, Türkçe ve İngilizce.", "Glossary", "The terms of the course in Turkish and English."),
  ] },
];
