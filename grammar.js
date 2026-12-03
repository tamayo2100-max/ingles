// Lecciones de gramática para la app familiar de inglés.
// Script de navegador simple: define la constante global GRAMMAR.

const GRAMMAR = {
  A1: [
    {
      id: "to-be",
      title: "El verbo to be",
      emoji: "🧱",
      explanation: `<p>El verbo <b>to be</b> significa <b>ser</b> y también <b>estar</b>. Es el verbo más importante del inglés y cambia según el sujeto.</p>
<table>
<tr><th>Sujeto</th><th>Afirmativo</th><th>Negativo</th></tr>
<tr><td>I</td><td>am (I'm)</td><td>am not (I'm not)</td></tr>
<tr><td>you / we / they</td><td>are</td><td>aren't</td></tr>
<tr><td>he / she / it</td><td>is</td><td>isn't</td></tr>
</table>
<p>Para preguntar, pon el verbo antes del sujeto: <i>Are you ready?</i>, <i>Is she at home?</i></p>
<p><b>Error típico:</b> en español decimos "tengo diez años" o "tengo hambre", pero en inglés se usa <b>to be</b>: <i>I am ten years old</i>, <i>I am hungry</i>. Tampoco olvides el sujeto: no digas "Is raining", sino <i>It is raining</i>.</p>`,
      examples: [
        ["I am a teacher.", "Soy profesor."],
        ["She is tired today.", "Ella está cansada hoy."],
        ["We are from Mexico.", "Somos de México."],
        ["Are you hungry?", "¿Tienes hambre?"],
        ["My son is ten years old.", "Mi hijo tiene diez años."]
      ],
      exercises: [
        { q: "She ___ a doctor.", options: ["is", "are", "am"], answer: "is", tip: "Con she/he/it se usa is." },
        { q: "I ___ very happy today.", options: ["am", "is", "are"], answer: "am", tip: "Con I siempre se usa am." },
        { q: "They ___ at home now.", options: ["is", "are", "am"], answer: "are", tip: "Con they, we y you se usa are." },
        { q: "My brother ___ twelve years old.", options: ["has", "is", "have"], answer: "is", tip: "La edad en inglés se dice con to be, no con have." },
        { q: "___ you from Colombia?", options: ["Is", "Are", "Am"], answer: "Are", tip: "En preguntas con you, el verbo are va antes del sujeto." },
        { q: "It ___ cold today, it's hot.", options: ["isn't", "aren't", "am not"], answer: "isn't", tip: "La forma negativa de is con it es isn't." }
      ]
    },
    {
      id: "present-simple",
      title: "El presente simple",
      emoji: "🔁",
      explanation: `<p>El <b>presente simple</b> se usa para rutinas, hábitos y hechos generales: <i>I work every day</i>.</p>
<p>Con <b>he, she, it</b> el verbo lleva <b>-s</b>: <i>she works</i>. Si termina en -o, -sh, -ch, -ss o -x, agrega <b>-es</b> (<i>goes, watches</i>). Si termina en consonante + y, cambia a <b>-ies</b> (<i>studies</i>). Ojo: <i>have</i> → <b>has</b>.</p>
<table>
<tr><th></th><th>I / you / we / they</th><th>he / she / it</th></tr>
<tr><td>Afirmativo</td><td>I play</td><td>She plays</td></tr>
<tr><td>Negativo</td><td>I don't play</td><td>She doesn't play</td></tr>
<tr><td>Pregunta</td><td>Do you play?</td><td>Does she play?</td></tr>
</table>
<p><b>Error típico:</b> olvidar la -s ("She work") o ponerla después de doesn't ("She doesn't works"). Con <b>doesn't</b> y <b>does</b> el verbo vuelve a su forma base.</p>`,
      examples: [
        ["I drink coffee every morning.", "Tomo café todas las mañanas."],
        ["My sister lives in Lima.", "Mi hermana vive en Lima."],
        ["He doesn't eat meat.", "Él no come carne."],
        ["Do you speak English?", "¿Hablas inglés?"],
        ["The store opens at nine.", "La tienda abre a las nueve."]
      ],
      exercises: [
        { q: "My mother ___ in a hospital.", options: ["works", "work", "working"], answer: "works", tip: "Con he/she/it el verbo lleva -s en presente simple." },
        { q: "We ___ English on Mondays.", options: ["study", "studies", "studying"], answer: "study", tip: "Con we el verbo va en forma base, sin -s." },
        { q: "He ___ like coffee.", options: ["don't", "doesn't", "isn't"], answer: "doesn't", tip: "Para negar con he/she/it se usa doesn't + verbo base." },
        { q: "___ your kids play soccer?", options: ["Do", "Does", "Are"], answer: "Do", tip: "Your kids equivale a they, así que la pregunta usa Do." },
        { q: "She ___ TV every night.", options: ["watchs", "watches", "watch"], answer: "watches", tip: "Los verbos que terminan en -ch agregan -es con she." },
        { q: "My dad ___ to work by bus.", options: ["go", "goes", "going"], answer: "goes", tip: "Go con he/she/it se convierte en goes." }
      ]
    },
    {
      id: "there-is-there-are",
      title: "There is / there are",
      emoji: "🏠",
      explanation: `<p>Para decir <b>hay</b> en inglés usamos <b>there is</b> o <b>there are</b>.</p>
<table>
<tr><th></th><th>Singular / incontable</th><th>Plural</th></tr>
<tr><td>Afirmativo</td><td>There is (There's)</td><td>There are</td></tr>
<tr><td>Negativo</td><td>There isn't</td><td>There aren't</td></tr>
<tr><td>Pregunta</td><td>Is there...?</td><td>Are there...?</td></tr>
</table>
<p>Usa <b>there is</b> con una sola cosa o con sustantivos incontables (<i>milk, water, money</i>). Usa <b>there are</b> con varias cosas. En negativos y preguntas es común usar <b>any</b>: <i>Are there any eggs?</i></p>
<p><b>Error típico:</b> traducir "hay" como "have" o "it has". No digas "Have a dog in the garden", sino <i>There is a dog in the garden</i>. Tampoco digas "There have three chairs": lo correcto es <i>There are three chairs</i>.</p>`,
      examples: [
        ["There is a park near my house.", "Hay un parque cerca de mi casa."],
        ["There are four people in my family.", "Hay cuatro personas en mi familia."],
        ["There isn't any bread.", "No hay pan."],
        ["Is there a pharmacy around here?", "¿Hay una farmacia por aquí?"],
        ["Are there any questions?", "¿Hay alguna pregunta?"]
      ],
      exercises: [
        { q: "There ___ a cat in the garden.", options: ["is", "are", "be"], answer: "is", tip: "Con una sola cosa (a cat) se usa there is." },
        { q: "There ___ three bedrooms in my house.", options: ["is", "are", "has"], answer: "are", tip: "Con varias cosas (three bedrooms) se usa there are." },
        { q: "There ___ any milk in the fridge.", options: ["isn't", "aren't", "not"], answer: "isn't", tip: "Milk es incontable, por eso va con is/isn't." },
        { q: "___ there any good restaurants near here?", options: ["Are", "Is", "Do"], answer: "Are", tip: "Restaurants es plural, así que la pregunta es Are there." },
        { q: "There ___ many books on the table.", options: ["is", "are", "have"], answer: "are", tip: "Many books es plural, por eso se usa are." },
        { q: "___ a bank on this street?", options: ["Is there", "Are there", "Has it"], answer: "Is there", tip: "Para preguntar si hay una cosa se invierte el orden: Is there." }
      ]
    },
    {
      id: "pronouns-possessives",
      title: "Pronombres y posesivos",
      emoji: "👤",
      explanation: `<p>Los pronombres cambian según su función en la oración.</p>
<table>
<tr><th>Sujeto</th><th>Objeto</th><th>Posesivo</th><th>Pronombre posesivo</th></tr>
<tr><td>I</td><td>me</td><td>my</td><td>mine</td></tr>
<tr><td>you</td><td>you</td><td>your</td><td>yours</td></tr>
<tr><td>he</td><td>him</td><td>his</td><td>his</td></tr>
<tr><td>she</td><td>her</td><td>her</td><td>hers</td></tr>
<tr><td>it</td><td>it</td><td>its</td><td>—</td></tr>
<tr><td>we</td><td>us</td><td>our</td><td>ours</td></tr>
<tr><td>they</td><td>them</td><td>their</td><td>theirs</td></tr>
</table>
<p>El posesivo va antes del sustantivo (<i>my car</i>); el pronombre posesivo va solo (<i>it's mine</i>).</p>
<p><b>Error típico:</b> en español "su" sirve para todo, pero en inglés depende del dueño: <i>his</i> si es de un hombre, <i>her</i> si es de una mujer, <i>their</i> si es de varios. Además, los posesivos no cambian en plural: <i>my friends</i>, nunca "mys friends".</p>`,
      examples: [
        ["This is my sister.", "Esta es mi hermana."],
        ["Ana loves her job.", "Ana ama su trabajo."],
        ["Pedro called his mom.", "Pedro llamó a su mamá."],
        ["Can you help us?", "¿Puedes ayudarnos?"],
        ["That bike is mine.", "Esa bicicleta es mía."]
      ],
      exercises: [
        { q: "Maria loves ___ dog.", options: ["her", "his", "its"], answer: "her", tip: "El perro es de María (una mujer), así que se usa her." },
        { q: "Carlos is washing ___ car.", options: ["his", "her", "their"], answer: "his", tip: "El auto es de Carlos (un hombre), así que se usa his." },
        { q: "This book isn't mine, it's ___.", options: ["yours", "your", "you"], answer: "yours", tip: "Sin sustantivo después se usa el pronombre posesivo yours." },
        { q: "Can you help ___, please?", options: ["me", "I", "my"], answer: "me", tip: "Después del verbo se usa el pronombre objeto me." },
        { q: "My parents sold ___ house.", options: ["their", "there", "they"], answer: "their", tip: "La casa es de mis padres (ellos), así que se usa their." },
        { q: "The dog is eating ___ food.", options: ["its", "it's", "his"], answer: "its", tip: "El posesivo de it es its, sin apóstrofo; it's significa it is." }
      ]
    },
    {
      id: "imperatives-lets",
      title: "Imperativos y let's",
      emoji: "👉",
      explanation: `<p>El <b>imperativo</b> sirve para dar órdenes, instrucciones o consejos. Se forma con el verbo en forma base, sin sujeto: <i>Open the door</i>, <i>Sit down, please</i>.</p>
<table>
<tr><th>Tipo</th><th>Forma</th><th>Ejemplo</th></tr>
<tr><td>Afirmativo</td><td>verbo base</td><td>Close the window.</td></tr>
<tr><td>Negativo</td><td>don't + verbo base</td><td>Don't run!</td></tr>
<tr><td>Sugerencia</td><td>let's + verbo base</td><td>Let's go to the park.</td></tr>
<tr><td>Sugerencia negativa</td><td>let's not + verbo base</td><td>Let's not wait.</td></tr>
</table>
<p>El imperativo es igual para una o varias personas. Agrega <b>please</b> para sonar más amable. <b>Let's</b> (let us) significa "vamos a..." e incluye a quien habla.</p>
<p><b>Error típico:</b> poner <b>to</b> o el sujeto: no digas "To open the door" ni "You don't run". Tampoco digas "Let's to go" o "Let's going": lo correcto es <i>Let's go</i>. Y para el negativo no uses "No run": di <i>Don't run</i>.</p>`,
      examples: [
        ["Open your book, please.", "Abre tu libro, por favor."],
        ["Don't touch the stove!", "¡No toques la estufa!"],
        ["Let's eat pizza tonight.", "Comamos pizza esta noche."],
        ["Be careful with the dog.", "Ten cuidado con el perro."],
        ["Let's not watch TV now.", "Mejor no veamos tele ahora."]
      ],
      exercises: [
        { q: "___ the door, please. It's cold.", options: ["Close", "Closes", "To close"], answer: "Close", tip: "El imperativo usa el verbo en forma base, sin to y sin -s." },
        { q: "___ run in the house!", options: ["Don't", "Not", "No"], answer: "Don't", tip: "El imperativo negativo se forma con don't + verbo base." },
        { q: "Let's ___ to the beach on Sunday.", options: ["go", "to go", "going"], answer: "go", tip: "Después de let's el verbo va en forma base." },
        { q: "It's late. ___ go home.", options: ["Let's", "Let", "Lets"], answer: "Let's", tip: "Para sugerir algo que nos incluye a todos se usa let's, con apóstrofo." },
        { q: "___ quiet, please. The baby is sleeping.", options: ["Be", "Are", "Is"], answer: "Be", tip: "El imperativo de to be es be: Be quiet, Be careful." },
        { q: "Let's ___ watch that movie, it's boring.", options: ["not", "don't", "no"], answer: "not", tip: "La sugerencia negativa se forma con let's not + verbo base." }
      ]
    },
    {
      id: "wh-questions",
      title: "Preguntas con what, where, when, who y how",
      emoji: "❓",
      explanation: `<p>Las <b>preguntas con wh-</b> piden información. En presente simple siguen este orden: <b>palabra wh- + do/does + sujeto + verbo base</b>.</p>
<table>
<tr><th>Palabra</th><th>Significado</th><th>Ejemplo</th></tr>
<tr><td>what</td><td>qué / cuál</td><td>What do you eat for breakfast?</td></tr>
<tr><td>where</td><td>dónde</td><td>Where does she work?</td></tr>
<tr><td>when</td><td>cuándo</td><td>When do they play soccer?</td></tr>
<tr><td>who</td><td>quién</td><td>Who do you live with?</td></tr>
<tr><td>how</td><td>cómo</td><td>How do you go to school?</td></tr>
</table>
<p>Usa <b>does</b> con he, she, it y <b>do</b> con I, you, we, they. Con el verbo <b>be</b> no se usa do: <i>Where is the bank?</i></p>
<p><b>Error típico:</b> olvidar do/does y copiar el orden del español: no digas "Where you live?", sino <i>Where do you live?</i> Tampoco pongas -s al verbo después de does: no "Where does he works?", sino <i>Where does he work?</i></p>`,
      examples: [
        ["What do you want for dinner?", "¿Qué quieres de cenar?"],
        ["Where does your sister live?", "¿Dónde vive tu hermana?"],
        ["When do you start work?", "¿Cuándo empiezas a trabajar?"],
        ["Who do you play with?", "¿Con quién juegas?"],
        ["How does he get to school?", "¿Cómo llega él a la escuela?"]
      ],
      exercises: [
        { q: "Where ___ you live?", options: ["do", "does", "are"], answer: "do", tip: "Con you, la pregunta en presente simple usa do." },
        { q: "What ___ your brother do on weekends?", options: ["does", "do", "is"], answer: "does", tip: "Your brother equivale a he, así que se usa does." },
        { q: "___ do you go to the gym? On Mondays and Fridays.", options: ["When", "Who", "What"], answer: "When", tip: "La respuesta es un momento, por eso se pregunta con when." },
        { q: "Where does she ___?", options: ["work", "works", "working"], answer: "work", tip: "Después de does el verbo vuelve a su forma base, sin -s." },
        { q: "___ do you go to work? By bus.", options: ["How", "Where", "Who"], answer: "How", tip: "Para preguntar la manera de hacer algo se usa how." },
        { q: "___ do you live with? With my parents.", options: ["Who", "What", "Where"], answer: "Who", tip: "Para preguntar por una persona se usa who." }
      ]
    }
  ],

  A2: [
    {
      id: "past-simple",
      title: "El pasado simple",
      emoji: "⏪",
      explanation: `<p>El <b>pasado simple</b> se usa para acciones terminadas en el pasado: <i>yesterday, last week, in 2010</i>.</p>
<p>Los verbos <b>regulares</b> agregan <b>-ed</b>: <i>work → worked, play → played, study → studied</i>. Los <b>irregulares</b> se aprenden de memoria: <i>go → went, have → had, buy → bought, see → saw, eat → ate</i>.</p>
<table>
<tr><th>Afirmativo</th><th>Negativo</th><th>Pregunta</th></tr>
<tr><td>She visited Paris.</td><td>She didn't visit Paris.</td><td>Did she visit Paris?</td></tr>
<tr><td>They went home.</td><td>They didn't go home.</td><td>Did they go home?</td></tr>
</table>
<p>La forma es igual para todos los sujetos: <i>I went, he went, we went</i>.</p>
<p><b>Error típico:</b> usar el verbo en pasado después de <b>did</b> o <b>didn't</b>. No digas "I didn't went" ni "Did you saw?". Como <b>did</b> ya marca el pasado, el verbo vuelve a su forma base: <i>I didn't go</i>, <i>Did you see?</i></p>`,
      examples: [
        ["I watched a movie last night.", "Vi una película anoche."],
        ["We went to the beach in July.", "Fuimos a la playa en julio."],
        ["She didn't call me.", "Ella no me llamó."],
        ["Did you finish your homework?", "¿Terminaste tu tarea?"],
        ["My grandparents bought this house in 1985.", "Mis abuelos compraron esta casa en 1985."]
      ],
      exercises: [
        { q: "Yesterday we ___ to the beach.", options: ["went", "goed", "go"], answer: "went", tip: "Go es irregular: su pasado es went." },
        { q: "I ___ my grandmother last weekend.", options: ["visited", "visit", "visits"], answer: "visited", tip: "Last weekend indica pasado, y visit es regular: visited." },
        { q: "She didn't ___ the movie.", options: ["like", "liked", "likes"], answer: "like", tip: "Después de didn't el verbo va en forma base." },
        { q: "___ you call your sister last night?", options: ["Did", "Do", "Were"], answer: "Did", tip: "Las preguntas en pasado simple se forman con Did + verbo base." },
        { q: "They ___ a new car in 2020.", options: ["bought", "buyed", "buy"], answer: "bought", tip: "Buy es irregular: su pasado es bought." },
        { q: "He ___ dinner at eight last night.", options: ["had", "haved", "has"], answer: "had", tip: "Have es irregular: su pasado es had." }
      ]
    },
    {
      id: "present-continuous",
      title: "Presente continuo vs presente simple",
      emoji: "🎬",
      explanation: `<p>El <b>presente continuo</b> (<b>am/is/are + verbo-ing</b>) describe lo que pasa <b>ahora mismo</b> o algo temporal: <i>I am cooking now</i>.</p>
<p>El <b>presente simple</b> describe <b>hábitos</b> y hechos generales: <i>I cook every day</i>.</p>
<table>
<tr><th>Presente continuo</th><th>Presente simple</th></tr>
<tr><td>now, right now, at the moment, look!</td><td>always, usually, every day, on Mondays</td></tr>
<tr><td>She is working now.</td><td>She works every day.</td></tr>
</table>
<p>Algunos verbos de estado casi nunca van en continuo: <i>know, like, love, want, need, understand, believe</i>.</p>
<p><b>Error típico:</b> en español decimos "estoy sabiendo" o "estoy queriendo" de forma coloquial, pero en inglés no: di <i>I know</i> y <i>I want</i>. Tampoco olvides el verbo <b>be</b>: no "She working", sino <i>She is working</i>.</p>`,
      examples: [
        ["The kids are playing in the garden.", "Los niños están jugando en el jardín."],
        ["I usually walk to work.", "Normalmente camino al trabajo."],
        ["What are you doing right now?", "¿Qué estás haciendo ahora mismo?"],
        ["She is staying with her aunt this week.", "Ella se está quedando con su tía esta semana."],
        ["I don't understand this word.", "No entiendo esta palabra."]
      ],
      exercises: [
        { q: "Look! The baby ___.", options: ["is sleeping", "sleeps", "sleep"], answer: "is sleeping", tip: "Look! indica que pasa ahora, así que se usa el presente continuo." },
        { q: "I usually ___ breakfast at seven.", options: ["have", "am having", "having"], answer: "have", tip: "Usually indica un hábito, por eso va en presente simple." },
        { q: "Be quiet, I ___ on the phone.", options: ["am talking", "talk", "talks"], answer: "am talking", tip: "La acción ocurre en este momento: am + verbo-ing." },
        { q: "She ___ to the gym every Saturday.", options: ["goes", "is going", "go"], answer: "goes", tip: "Every Saturday es una rutina, así que se usa el presente simple." },
        { q: "What ___ you doing right now?", options: ["are", "do", "is"], answer: "are", tip: "El presente continuo con you usa are + verbo-ing." },
        { q: "I ___ the answer.", options: ["know", "am knowing", "knowing"], answer: "know", tip: "Know es un verbo de estado y no se usa en continuo." }
      ]
    },
    {
      id: "future-going-to-will",
      title: "El futuro con going to y will",
      emoji: "🔮",
      explanation: `<p>En inglés hay dos formas principales de hablar del futuro.</p>
<table>
<tr><th>Going to</th><th>Will</th></tr>
<tr><td>Planes ya decididos</td><td>Decisiones del momento</td></tr>
<tr><td>Predicciones con evidencia</td><td>Promesas, ofertas y opiniones</td></tr>
<tr><td>We're going to travel in May.</td><td>I'll help you with that.</td></tr>
<tr><td>Look at the sky! It's going to rain.</td><td>I think it will rain.</td></tr>
</table>
<p><b>Going to</b> necesita el verbo <b>be</b>: <i>I am going to, she is going to</i>. <b>Will</b> es igual para todos y su negativo es <b>won't</b>.</p>
<p><b>Error típico:</b> poner <b>to</b> después de will ("I will to call you"). Lo correcto es <i>I will call you</i>. También es común usar el presente para ofrecer ayuda, como en español "¿te ayudo?": en inglés di <i>I'll help you</i>, no "I help you".</p>`,
      examples: [
        ["I'm going to start a new job next month.", "Voy a empezar un trabajo nuevo el próximo mes."],
        ["It's going to be a long day.", "Va a ser un día largo."],
        ["Don't worry, I'll call you later.", "No te preocupes, te llamo más tarde."],
        ["I think you will like this book.", "Creo que te va a gustar este libro."],
        ["We won't forget your birthday.", "No vamos a olvidar tu cumpleaños."]
      ],
      exercises: [
        { q: "Look at those clouds! It ___ rain.", options: ["is going to", "will", "goes to"], answer: "is going to", tip: "Hay evidencia (las nubes), por eso se usa going to." },
        { q: "The phone is ringing. I ___ get it!", options: ["will", "am going to", "going to"], answer: "will", tip: "Es una decisión que tomas en el momento, así que se usa will." },
        { q: "We ___ visit Cancún next summer. We already have the tickets.", options: ["are going to", "will", "go"], answer: "are going to", tip: "Es un plan ya decidido, por eso se usa going to." },
        { q: "I promise I ___ tell anyone.", options: ["won't", "am not going", "don't"], answer: "won't", tip: "Las promesas se expresan con will; su negativo es won't." },
        { q: "I think she ___ love the gift.", options: ["will", "is going", "going"], answer: "will", tip: "Una opinión sobre el futuro con I think va con will." },
        { q: "What ___ you going to do this weekend?", options: ["are", "will", "do"], answer: "are", tip: "Going to necesita el verbo be: are you going to." }
      ]
    },
    {
      id: "comparatives-superlatives",
      title: "Comparativos y superlativos",
      emoji: "⚖️",
      explanation: `<p>Los <b>comparativos</b> comparan dos cosas y usan <b>than</b> (que). Los <b>superlativos</b> indican el máximo y llevan <b>the</b>.</p>
<table>
<tr><th>Adjetivo</th><th>Comparativo</th><th>Superlativo</th></tr>
<tr><td>tall (corto)</td><td>taller</td><td>the tallest</td></tr>
<tr><td>easy (termina en -y)</td><td>easier</td><td>the easiest</td></tr>
<tr><td>big</td><td>bigger</td><td>the biggest</td></tr>
<tr><td>expensive (largo)</td><td>more expensive</td><td>the most expensive</td></tr>
<tr><td>good</td><td>better</td><td>the best</td></tr>
<tr><td>bad</td><td>worse</td><td>the worst</td></tr>
</table>
<p>Los adjetivos de una sílaba agregan <b>-er/-est</b>; los de tres o más sílabas usan <b>more/most</b>.</p>
<p><b>Error típico:</b> traducir "más grande" como "more big" o "más mejor" como "more better". Di <i>bigger</i> y <i>better</i>. Y para "que" en una comparación usa <b>than</b>, no "that": <i>She is older than me</i>.</p>`,
      examples: [
        ["My brother is older than me.", "Mi hermano es mayor que yo."],
        ["This phone is more expensive than that one.", "Este teléfono es más caro que ese."],
        ["Today is hotter than yesterday.", "Hoy hace más calor que ayer."],
        ["She is the best student in the class.", "Ella es la mejor estudiante de la clase."],
        ["It was the worst day of the year.", "Fue el peor día del año."]
      ],
      exercises: [
        { q: "My brother is ___ than me.", options: ["taller", "more tall", "tallest"], answer: "taller", tip: "Tall es un adjetivo corto, así que el comparativo es taller." },
        { q: "This is the ___ day of my life!", options: ["best", "better", "goodest"], answer: "best", tip: "El superlativo irregular de good es the best." },
        { q: "Spanish is ___ than English for me.", options: ["easier", "more easy", "easiest"], answer: "easier", tip: "Los adjetivos terminados en -y cambian a -ier: easier." },
        { q: "This movie is ___ interesting than the book.", options: ["more", "most", "very"], answer: "more", tip: "Interesting es largo y va con than, así que se usa more." },
        { q: "Mount Everest is the ___ mountain in the world.", options: ["highest", "higher", "most high"], answer: "highest", tip: "Con the y in the world se necesita el superlativo highest." },
        { q: "Today the weather is ___ than yesterday.", options: ["worse", "badder", "worst"], answer: "worse", tip: "El comparativo irregular de bad es worse." }
      ]
    },
    {
      id: "frequency-adverbs",
      title: "Adverbios de frecuencia",
      emoji: "📅",
      explanation: `<p>Los <b>adverbios de frecuencia</b> dicen con qué frecuencia hacemos algo.</p>
<table>
<tr><th>Adverbio</th><th>Significado</th><th>Frecuencia</th></tr>
<tr><td>always</td><td>siempre</td><td>100%</td></tr>
<tr><td>usually</td><td>normalmente</td><td>80%</td></tr>
<tr><td>often</td><td>a menudo</td><td>60%</td></tr>
<tr><td>sometimes</td><td>a veces</td><td>40%</td></tr>
<tr><td>never</td><td>nunca</td><td>0%</td></tr>
</table>
<p>La posición es importante:</p>
<ul>
<li><b>Antes</b> del verbo principal: <i>I always drink coffee</i>.</li>
<li><b>Después</b> del verbo <b>be</b>: <i>She is never late</i>.</li>
<li>Entre el sujeto y el verbo en preguntas: <i>Do you usually walk?</i></li>
</ul>
<p><b>Error típico:</b> poner el adverbio después del verbo, como a veces hacemos en español: no digas "I drink always coffee", sino <i>I always drink coffee</i>. Y como <b>never</b> ya es negativo, no lo combines con don't: no "I don't never eat meat", sino <i>I never eat meat</i>.</p>`,
      examples: [
        ["I always brush my teeth before bed.", "Siempre me lavo los dientes antes de dormir."],
        ["We usually have lunch at two.", "Normalmente comemos a las dos."],
        ["My dad is never late.", "Mi papá nunca llega tarde."],
        ["She sometimes reads in the park.", "A veces ella lee en el parque."],
        ["Do you often go to the movies?", "¿Vas al cine a menudo?"]
      ],
      exercises: [
        { q: "I ___ drink coffee in the morning. Every day!", options: ["always", "never", "sometimes"], answer: "always", tip: "Every day indica el cien por ciento, así que se usa always." },
        { q: "She ___ late for work.", options: ["is never", "never is", "never"], answer: "is never", tip: "Con el verbo be, el adverbio de frecuencia va después: is never." },
        { q: "We ___ to the beach in summer.", options: ["usually go", "go usually", "are usually go"], answer: "usually go", tip: "El adverbio de frecuencia va antes del verbo principal." },
        { q: "I ___ eat meat. I'm a vegetarian.", options: ["never", "always", "don't never"], answer: "never", tip: "Never ya es negativo, así que no necesita don't." },
        { q: "Do you ___ walk to school?", options: ["usually", "usual", "use"], answer: "usually", tip: "En preguntas, el adverbio va entre el sujeto y el verbo principal." },
        { q: "My kids ___ happy on Saturdays.", options: ["are always", "always are", "always"], answer: "are always", tip: "Después de are va el adverbio: are always." }
      ]
    },
    {
      id: "countable-uncountable",
      title: "Contables e incontables: some, any, much, many",
      emoji: "🍎",
      explanation: `<p>Los sustantivos <b>contables</b> se pueden contar (<i>an apple, two apples</i>). Los <b>incontables</b> no tienen plural (<i>water, money, rice, bread, information</i>).</p>
<table>
<tr><th>Palabra</th><th>Uso</th><th>Ejemplo</th></tr>
<tr><td>some</td><td>afirmativas y ofrecimientos</td><td>I have some apples.</td></tr>
<tr><td>any</td><td>negativas y preguntas</td><td>Is there any milk?</td></tr>
<tr><td>many</td><td>contables (plural)</td><td>How many eggs?</td></tr>
<tr><td>much</td><td>incontables</td><td>How much water?</td></tr>
<tr><td>a lot of</td><td>los dos tipos</td><td>a lot of friends, a lot of time</td></tr>
</table>
<p><b>Much</b> y <b>many</b> son más comunes en negativas y preguntas; en afirmativas suena más natural <b>a lot of</b>: <i>I have a lot of work</i>. Para ofrecer algo se usa some: <i>Would you like some tea?</i></p>
<p><b>Error típico:</b> poner en plural palabras que en español sí lo tienen: no digas "informations", "advices" ni "furnitures". Son incontables: <i>some information</i>, <i>some advice</i>. Y no digas "How much people?", sino <i>How many people?</i></p>`,
      examples: [
        ["There are some cookies on the table.", "Hay unas galletas en la mesa."],
        ["We don't have any milk.", "No tenemos leche."],
        ["How many children do you have?", "¿Cuántos hijos tienes?"],
        ["I don't have much time today.", "No tengo mucho tiempo hoy."],
        ["She has a lot of friends at school.", "Ella tiene muchos amigos en la escuela."]
      ],
      exercises: [
        { q: "How ___ brothers do you have?", options: ["many", "much", "a lot"], answer: "many", tip: "Brothers es contable y está en plural, así que se usa many." },
        { q: "I don't have ___ money right now.", options: ["much", "many", "a"], answer: "much", tip: "Money es incontable, por eso va con much." },
        { q: "Are there ___ eggs in the fridge?", options: ["any", "some", "much"], answer: "any", tip: "En preguntas normalmente se usa any." },
        { q: "I bought ___ bread for breakfast.", options: ["some", "any", "many"], answer: "some", tip: "En oraciones afirmativas se usa some." },
        { q: "Can you give me some ___?", options: ["advice", "advices", "an advice"], answer: "advice", tip: "Advice es incontable en inglés: nunca lleva -s ni a/an." },
        { q: "She drinks ___ water every day.", options: ["a lot of", "many", "any"], answer: "a lot of", tip: "En afirmativas con incontables lo más natural es a lot of." }
      ]
    }
  ],

  B1: [
    {
      id: "present-perfect",
      title: "El present perfect",
      emoji: "✅",
      explanation: `<p>El <b>present perfect</b> se forma con <b>have/has + participio</b>: <i>I have seen, she has eaten</i>. Conecta el pasado con el presente.</p>
<table>
<tr><th>Palabra</th><th>Uso</th><th>Ejemplo</th></tr>
<tr><td>ever</td><td>alguna vez (preguntas)</td><td>Have you ever been to Peru?</td></tr>
<tr><td>never</td><td>nunca</td><td>I have never seen snow.</td></tr>
<tr><td>already</td><td>ya</td><td>She has already left.</td></tr>
<tr><td>yet</td><td>todavía / ya (negativas y preguntas)</td><td>Have you eaten yet?</td></tr>
<tr><td>for</td><td>durante un periodo</td><td>for ten years</td></tr>
<tr><td>since</td><td>desde un momento</td><td>since 2015</td></tr>
</table>
<p><b>Error típico:</b> decir "I live here since 2015" porque en español usamos el presente ("vivo aquí desde..."). En inglés es <i>I have lived here since 2015</i>. Además, no lo uses con un tiempo pasado específico: no "I have seen him yesterday", sino <i>I saw him yesterday</i>.</p>`,
      examples: [
        ["Have you ever eaten sushi?", "¿Alguna vez has comido sushi?"],
        ["I have never been to Europe.", "Nunca he ido a Europa."],
        ["We have lived here for ten years.", "Vivimos aquí desde hace diez años."],
        ["She hasn't finished her project yet.", "Ella todavía no ha terminado su proyecto."],
        ["They have already arrived.", "Ya llegaron."]
      ],
      exercises: [
        { q: "Have you ___ been to Peru?", options: ["ever", "never", "yet"], answer: "ever", tip: "Para preguntar si alguna vez hiciste algo se usa ever." },
        { q: "I have lived in this city ___ 2018.", options: ["since", "for", "from"], answer: "since", tip: "2018 es un punto de inicio, por eso se usa since." },
        { q: "She has worked here ___ ten years.", options: ["for", "since", "during"], answer: "for", tip: "Ten years es un periodo de tiempo, por eso se usa for." },
        { q: "Have you finished your homework ___?", options: ["yet", "already", "ever"], answer: "yet", tip: "Yet va al final de preguntas y negativas en present perfect." },
        { q: "We have ___ eaten, thanks.", options: ["already", "yet", "ever"], answer: "already", tip: "Already significa ya en oraciones afirmativas y va antes del participio." },
        { q: "I ___ never seen snow.", options: ["have", "has", "am"], answer: "have", tip: "El present perfect con I se forma con have + participio." }
      ]
    },
    {
      id: "conditionals-1-2",
      title: "Primer y segundo condicional",
      emoji: "🔀",
      explanation: `<p>Los condicionales expresan qué pasa <b>si</b> se cumple una condición.</p>
<table>
<tr><th>Tipo</th><th>Estructura</th><th>Uso</th></tr>
<tr><td>Primero</td><td>If + presente, will + verbo</td><td>Situaciones reales o probables</td></tr>
<tr><td>Segundo</td><td>If + pasado, would + verbo</td><td>Situaciones imaginarias o poco probables</td></tr>
</table>
<p><i>If it rains, we will stay home.</i> (Es posible que llueva.)<br><i>If I had a lot of money, I would buy a farm.</i> (No tengo mucho dinero.)</p>
<p>En el segundo condicional se recomienda <b>were</b> para todas las personas: <i>If I were you...</i> (Yo que tú...).</p>
<p><b>Error típico:</b> poner <b>will</b> o <b>would</b> en la parte del <b>if</b>. No digas "If it will rain" ni "If I would have money". Después de <b>if</b> va el presente (primer condicional) o el pasado (segundo condicional).</p>`,
      examples: [
        ["If you hurry, you will catch the bus.", "Si te apuras, vas a alcanzar el autobús."],
        ["If it's sunny tomorrow, we'll go to the park.", "Si mañana hace sol, iremos al parque."],
        ["If I had more time, I would read more.", "Si tuviera más tiempo, leería más."],
        ["If I were you, I would call her.", "Yo que tú, la llamaría."],
        ["What would you do if you lost your phone?", "¿Qué harías si perdieras tu teléfono?"]
      ],
      exercises: [
        { q: "If it ___ tomorrow, we will stay home.", options: ["rains", "will rain", "rained"], answer: "rains", tip: "En el primer condicional, después de if va el presente simple." },
        { q: "If I ___ rich, I would travel the world.", options: ["were", "am", "will be"], answer: "were", tip: "En el segundo condicional se usa were después de if, también con I." },
        { q: "If you study, you ___ pass the exam.", options: ["will", "would", "are"], answer: "will", tip: "Es una situación real (if + presente), así que el resultado va con will." },
        { q: "If I had more time, I ___ learn to play the guitar.", options: ["would", "will", "did"], answer: "would", tip: "If + pasado indica algo imaginario, por eso el resultado lleva would." },
        { q: "What would you do if you ___ a million dollars?", options: ["won", "win", "will win"], answer: "won", tip: "Con would en el resultado, la parte con if va en pasado." },
        { q: "If she ___ the bus, she'll be late.", options: ["misses", "will miss", "missed"], answer: "misses", tip: "El resultado tiene will ('ll), así que después de if va el presente." }
      ]
    },
    {
      id: "modals",
      title: "Modales: must, have to, should, might",
      emoji: "📏",
      explanation: `<p>Los verbos <b>modales</b> expresan obligación, consejo o posibilidad. Después de ellos va el verbo en forma base, sin <b>to</b>.</p>
<table>
<tr><th>Modal</th><th>Significado</th><th>Ejemplo</th></tr>
<tr><td>must</td><td>obligación fuerte o personal</td><td>I must study more.</td></tr>
<tr><td>have to / has to</td><td>obligación externa (reglas)</td><td>She has to wear a uniform.</td></tr>
<tr><td>mustn't</td><td>prohibición</td><td>You mustn't park here.</td></tr>
<tr><td>don't have to</td><td>no es necesario</td><td>You don't have to come.</td></tr>
<tr><td>should</td><td>consejo</td><td>You should rest.</td></tr>
<tr><td>might</td><td>posibilidad</td><td>It might snow.</td></tr>
</table>
<p><b>Error típico:</b> decir "You must to go" porque en español decimos "tienes que ir". Lo correcto es <i>You must go</i>. También se confunden <b>mustn't</b> (está prohibido) y <b>don't have to</b> (no es necesario): significan cosas muy distintas.</p>`,
      examples: [
        ["You should drink more water.", "Deberías tomar más agua."],
        ["I have to work on Saturday.", "Tengo que trabajar el sábado."],
        ["You mustn't touch that.", "No debes tocar eso."],
        ["We don't have to wear a tie.", "No tenemos que usar corbata."],
        ["She might come to the party.", "Puede que ella venga a la fiesta."]
      ],
      exercises: [
        { q: "You ___ smoke in the hospital. It's forbidden.", options: ["mustn't", "don't have to", "might"], answer: "mustn't", tip: "Algo prohibido se expresa con mustn't." },
        { q: "Tomorrow is Sunday, so I ___ get up early.", options: ["don't have to", "mustn't", "must"], answer: "don't have to", tip: "Don't have to significa que no es necesario, no que esté prohibido." },
        { q: "You look tired. You ___ go to bed early.", options: ["should", "might", "mustn't"], answer: "should", tip: "Para dar un consejo se usa should." },
        { q: "Take an umbrella. It ___ rain later.", options: ["might", "has to", "mustn't"], answer: "might", tip: "Might expresa una posibilidad, algo que puede pasar." },
        { q: "She ___ wear a uniform at her new job.", options: ["has to", "have to", "must to"], answer: "has to", tip: "Con she se usa has to, y must nunca lleva to." },
        { q: "You must ___ your seatbelt.", options: ["wear", "to wear", "wearing"], answer: "wear", tip: "Después de un modal el verbo va en forma base, sin to." }
      ]
    },
    {
      id: "gerund-infinitive",
      title: "Verbos con gerundio o infinitivo",
      emoji: "🎯",
      explanation: `<p>Cuando un verbo va después de otro, el segundo puede ir en <b>gerundio (-ing)</b> o en <b>infinitivo (to + verbo)</b>. Depende del primer verbo.</p>
<table>
<tr><th>+ gerundio (-ing)</th><th>+ infinitivo (to)</th></tr>
<tr><td>enjoy, finish, avoid, mind, keep, suggest, practice</td><td>want, need, decide, hope, plan, promise, would like</td></tr>
<tr><td>I enjoy reading.</td><td>I want to read.</td></tr>
</table>
<p>Después de una <b>preposición</b> (in, at, of, about, after, before) siempre va gerundio: <i>She is good at dancing</i>.</p>
<p>Algunos verbos aceptan los dos, como <i>like, love, start, begin</i>. Otros cambian de significado: <i>I stopped smoking</i> (dejé de fumar) vs <i>I stopped to smoke</i> (me detuve para fumar).</p>
<p><b>Error típico:</b> traducir directamente del español. No digas "I want go" ni "I enjoy to cook": lo correcto es <i>I want to go</i> y <i>I enjoy cooking</i>.</p>`,
      examples: [
        ["I enjoy walking in the park.", "Disfruto caminar en el parque."],
        ["She wants to learn French.", "Ella quiere aprender francés."],
        ["We decided to stay at home.", "Decidimos quedarnos en casa."],
        ["He is interested in buying a car.", "Él está interesado en comprar un auto."],
        ["Have you finished cleaning your room?", "¿Terminaste de limpiar tu cuarto?"]
      ],
      exercises: [
        { q: "I enjoy ___ for my family.", options: ["cooking", "to cook", "cook"], answer: "cooking", tip: "Enjoy siempre va seguido de un verbo con -ing." },
        { q: "We decided ___ a new house.", options: ["to buy", "buying", "buy"], answer: "to buy", tip: "Decide va seguido de to + verbo." },
        { q: "She is good at ___ problems.", options: ["solving", "to solve", "solve"], answer: "solving", tip: "Después de una preposición como at se usa el gerundio." },
        { q: "Do you mind ___ the window?", options: ["opening", "to open", "open"], answer: "opening", tip: "Mind va seguido de un verbo con -ing." },
        { q: "They want ___ English this year.", options: ["to learn", "learning", "learn"], answer: "to learn", tip: "Want siempre va seguido de to + verbo." },
        { q: "He finally finished ___ his book.", options: ["writing", "to write", "write"], answer: "writing", tip: "Finish va seguido de un verbo con -ing." }
      ]
    },
    {
      id: "used-to",
      title: "Used to, be used to y get used to",
      emoji: "🕰️",
      explanation: `<p>Estas tres expresiones se parecen, pero significan cosas distintas.</p>
<table>
<tr><th>Estructura</th><th>Significado</th><th>Ejemplo</th></tr>
<tr><td>used to + verbo base</td><td>hábito pasado que ya no ocurre (solía)</td><td>I used to play the piano.</td></tr>
<tr><td>be used to + -ing / sustantivo</td><td>estar acostumbrado</td><td>I'm used to getting up early.</td></tr>
<tr><td>get used to + -ing / sustantivo</td><td>acostumbrarse (proceso)</td><td>She is getting used to the cold.</td></tr>
</table>
<p>En negativas y preguntas, <b>used to</b> pierde la -d: <i>I didn't use to like vegetables</i>, <i>Did you use to live here?</i></p>
<p>En <b>be used to</b> y <b>get used to</b>, la palabra <b>to</b> es una preposición, por eso le sigue un verbo con <b>-ing</b>.</p>
<p><b>Error típico:</b> decir "I am used to get up early" o "I use to play soccer" para hablar del presente. Lo correcto es <i>I'm used to getting up early</i>, y para hábitos actuales usa el presente simple: <i>I usually play soccer</i>.</p>`,
      examples: [
        ["I used to live in Guadalajara.", "Antes vivía en Guadalajara."],
        ["We didn't use to have a car.", "Antes no teníamos auto."],
        ["She is used to working at night.", "Ella está acostumbrada a trabajar de noche."],
        ["I can't get used to this weather.", "No me puedo acostumbrar a este clima."],
        ["Did you use to play with dolls?", "¿Solías jugar con muñecas?"]
      ],
      exercises: [
        { q: "When I was a child, I ___ climb trees.", options: ["used to", "am used to", "use to"], answer: "used to", tip: "Para un hábito del pasado que ya no ocurre se usa used to + verbo base." },
        { q: "I'm used to ___ up early for work.", options: ["getting", "get", "got"], answer: "getting", tip: "Después de be used to va un verbo con -ing." },
        { q: "Did you ___ to have long hair?", options: ["use", "used", "using"], answer: "use", tip: "En preguntas con did, used to pierde la -d: use to." },
        { q: "It's hard, but I'm ___ used to the new job.", options: ["getting", "being", "using"], answer: "getting", tip: "Get used to describe el proceso de acostumbrarse." },
        { q: "She ___ used to driving on the left; she has lived in London for years.", options: ["is", "gets", "does"], answer: "is", tip: "Si ya estás acostumbrado, se usa be used to: is used to." },
        { q: "My grandpa didn't ___ to watch TV, but now he loves it.", options: ["use", "used", "uses"], answer: "use", tip: "Después de didn't se escribe use to, sin -d." }
      ]
    },
    {
      id: "indirect-questions-tags",
      title: "Preguntas indirectas y question tags",
      emoji: "🤔",
      explanation: `<p>Las <b>preguntas indirectas</b> suenan más educadas. Empiezan con frases como <i>Can you tell me...?</i>, <i>Do you know...?</i> o <i>I wonder...</i>, y luego usan el <b>orden de afirmación</b> (sujeto + verbo), sin do/does/did.</p>
<table>
<tr><th>Pregunta directa</th><th>Pregunta indirecta</th></tr>
<tr><td>Where is the station?</td><td>Do you know where the station is?</td></tr>
<tr><td>What time does it open?</td><td>Can you tell me what time it opens?</td></tr>
<tr><td>Is he coming?</td><td>Do you know if he is coming?</td></tr>
</table>
<p>Los <b>question tags</b> son preguntitas al final, como "¿verdad?" o "¿no?". Si la oración es afirmativa, el tag es negativo, y al revés. Se repite el auxiliar: <i>You're tired, aren't you?</i>, <i>She doesn't eat meat, does she?</i>, <i>They went home, didn't they?</i></p>
<p><b>Error típico:</b> mantener el orden de pregunta: no "Do you know where is the bank?", sino <i>Do you know where the bank is?</i> Y en los tags no uses siempre "isn't it?": el auxiliar cambia según el verbo, como en <i>You like it, don't you?</i></p>`,
      examples: [
        ["Do you know where the bathroom is?", "¿Sabes dónde está el baño?"],
        ["Can you tell me what time the store opens?", "¿Me puedes decir a qué hora abre la tienda?"],
        ["I wonder if she will come.", "Me pregunto si ella vendrá."],
        ["It's a beautiful day, isn't it?", "Es un día hermoso, ¿verdad?"],
        ["You don't like spicy food, do you?", "No te gusta la comida picante, ¿verdad?"]
      ],
      exercises: [
        { q: "Do you know where the bank ___?", options: ["is", "does", "are"], answer: "is", tip: "En una pregunta indirecta el verbo va después del sujeto: the bank is." },
        { q: "Can you tell me what time the movie ___?", options: ["starts", "does start", "start"], answer: "starts", tip: "Las preguntas indirectas no usan does, así que el verbo lleva -s como en una afirmación." },
        { q: "I wonder ___ he likes the gift.", options: ["if", "does", "that"], answer: "if", tip: "Para preguntas de sí o no en forma indirecta se usa if." },
        { q: "You're from Chile, ___?", options: ["aren't you", "are you", "don't you"], answer: "aren't you", tip: "Una oración afirmativa con are lleva un tag negativo: aren't you." },
        { q: "She doesn't speak French, ___?", options: ["does she", "doesn't she", "is she"], answer: "does she", tip: "Si la oración es negativa, el tag es afirmativo con el mismo auxiliar." },
        { q: "They went to the party, ___?", options: ["didn't they", "weren't they", "don't they"], answer: "didn't they", tip: "En pasado simple afirmativo el tag se forma con didn't." }
      ]
    }
  ],

  B2: [
    {
      id: "passive-voice",
      title: "La voz pasiva",
      emoji: "🔄",
      explanation: `<p>La <b>voz pasiva</b> pone el foco en la acción o en quien la recibe, no en quien la hace. Se forma con <b>be + participio</b>. Si quieres mencionar quién hizo la acción, usa <b>by</b>.</p>
<table>
<tr><th>Tiempo</th><th>Voz pasiva</th></tr>
<tr><td>Presente simple</td><td>The room is cleaned every day.</td></tr>
<tr><td>Pasado simple</td><td>The bridge was built in 1950.</td></tr>
<tr><td>Present perfect</td><td>The car has been repaired.</td></tr>
<tr><td>Futuro</td><td>The results will be announced.</td></tr>
<tr><td>Modal</td><td>This can be done online.</td></tr>
</table>
<p>El verbo <b>be</b> cambia según el tiempo; el participio no cambia.</p>
<p><b>Error típico:</b> olvidar el verbo <b>be</b> ("The house built in 1990"). Además, muchas frases con "se" en español se traducen con pasiva: "Se habla inglés" → <i>English is spoken</i>, "Se vende casa" → <i>House for sale</i> o <i>A house is being sold</i>.</p>`,
      examples: [
        ["English is spoken all over the world.", "El inglés se habla en todo el mundo."],
        ["This song was written by my uncle.", "Esta canción fue escrita por mi tío."],
        ["The package will be delivered tomorrow.", "El paquete será entregado mañana."],
        ["The windows have been cleaned.", "Las ventanas ya fueron limpiadas."],
        ["Smoking is not allowed here.", "No se permite fumar aquí."]
      ],
      exercises: [
        { q: "This bridge ___ in 1950.", options: ["was built", "built", "is build"], answer: "was built", tip: "Es una pasiva en pasado: was + participio built." },
        { q: "Spanish ___ in many countries.", options: ["is spoken", "speaks", "is speaking"], answer: "is spoken", tip: "El idioma no habla, es hablado: is + participio spoken." },
        { q: "The letters ___ tomorrow.", options: ["will be sent", "will send", "will sending"], answer: "will be sent", tip: "La pasiva en futuro se forma con will be + participio." },
        { q: "The thief has ___ arrested.", options: ["been", "be", "being"], answer: "been", tip: "La pasiva en present perfect es has been + participio." },
        { q: "The Mona Lisa was painted ___ Leonardo da Vinci.", options: ["by", "for", "from"], answer: "by", tip: "Para indicar quién hizo la acción en pasiva se usa by." },
        { q: "The room ___ cleaned every day.", options: ["is", "has", "does"], answer: "is", tip: "La pasiva en presente simple se forma con is/are + participio." }
      ]
    },
    {
      id: "reported-speech",
      title: "El estilo indirecto (reported speech)",
      emoji: "🗣️",
      explanation: `<p>El <b>estilo indirecto</b> sirve para contar lo que otra persona dijo. Cuando el verbo introductorio está en pasado (<i>said, told, asked</i>), los tiempos suelen "retroceder".</p>
<table>
<tr><th>Lo que dijo</th><th>Estilo indirecto</th></tr>
<tr><td>"I am tired."</td><td>She said (that) she was tired.</td></tr>
<tr><td>"I have finished."</td><td>He said he had finished.</td></tr>
<tr><td>"I saw it."</td><td>He said he had seen it.</td></tr>
<tr><td>"I will help."</td><td>She said she would help.</td></tr>
<tr><td>"I can swim."</td><td>He said he could swim.</td></tr>
</table>
<p>También cambian palabras de tiempo y lugar: <i>tomorrow → the next day, here → there</i>. En preguntas se usa <b>asked if</b> o <b>asked + palabra interrogativa</b>, con orden de afirmación: <i>She asked where I lived</i>.</p>
<p><b>Error típico:</b> decir "He said me". Con persona se usa <b>told</b>: <i>He told me</i>. Y no inviertas el orden en preguntas indirectas: no "She asked where did I live".</p>`,
      examples: [
        ["She said she was hungry.", "Ella dijo que tenía hambre."],
        ["He told me he would call later.", "Él me dijo que llamaría más tarde."],
        ["They said they had already eaten.", "Dijeron que ya habían comido."],
        ["My boss asked if I could work on Saturday.", "Mi jefe me preguntó si podía trabajar el sábado."],
        ["She asked me where I lived.", "Ella me preguntó dónde vivía."]
      ],
      exercises: [
        { q: "\"I am tired.\" → She said that she ___ tired.", options: ["was", "is", "were"], answer: "was", tip: "En estilo indirecto, am/is pasa a was." },
        { q: "He ___ me that he was busy.", options: ["told", "said", "spoke"], answer: "told", tip: "Cuando mencionas a la persona (me), se usa told, no said." },
        { q: "\"I will call you.\" → She said she ___ call me.", options: ["would", "will", "can"], answer: "would", tip: "En estilo indirecto, will pasa a would." },
        { q: "She asked me where I ___.", options: ["lived", "did live", "do live"], answer: "lived", tip: "Las preguntas indirectas usan el orden de afirmación, sin did." },
        { q: "\"We have finished.\" → They said they ___ finished.", options: ["had", "have", "has"], answer: "had", tip: "En estilo indirecto, have finished pasa a had finished." },
        { q: "He asked me ___ I liked pizza.", options: ["if", "that", "what"], answer: "if", tip: "Las preguntas de sí o no se reportan con if." }
      ]
    },
    {
      id: "third-mixed-conditional",
      title: "Tercer condicional y condicional mixto",
      emoji: "⏳",
      explanation: `<p>El <b>tercer condicional</b> habla de situaciones imaginarias en el <b>pasado</b>: cosas que no pasaron y sus resultados.</p>
<p><b>If + had + participio, would have + participio</b><br><i>If I had studied, I would have passed.</i> (No estudié y no aprobé.)</p>
<p>El <b>condicional mixto</b> combina tiempos. El más común une una condición pasada con un resultado presente:</p>
<table>
<tr><th>Condición</th><th>Resultado</th></tr>
<tr><td>If I had studied medicine,</td><td>I would be a doctor now.</td></tr>
<tr><td>If I weren't so shy,</td><td>I would have talked to her yesterday.</td></tr>
</table>
<p>Puedes usar <b>could have</b> o <b>might have</b> en lugar de would have.</p>
<p><b>Error típico:</b> poner would en las dos partes ("If I would have known..."), calcando el "si lo habría sabido" coloquial. Lo correcto es <i>If I had known, I would have told you</i>. Y ojo: se escribe <b>would have</b>, nunca "would of".</p>`,
      examples: [
        ["If I had known, I would have told you.", "Si lo hubiera sabido, te lo habría dicho."],
        ["If we had left earlier, we wouldn't have missed the flight.", "Si hubiéramos salido antes, no habríamos perdido el vuelo."],
        ["She would have come if you had invited her.", "Ella habría venido si la hubieras invitado."],
        ["If I had saved more money, I would have a car now.", "Si hubiera ahorrado más dinero, ahora tendría un auto."],
        ["If he weren't so lazy, he would have finished on time.", "Si no fuera tan flojo, habría terminado a tiempo."]
      ],
      exercises: [
        { q: "If I ___ earlier, I wouldn't have missed the train.", options: ["had left", "left", "would have left"], answer: "had left", tip: "En el tercer condicional, después de if va had + participio." },
        { q: "If she had studied, she ___ the exam.", options: ["would have passed", "would pass", "had passed"], answer: "would have passed", tip: "El resultado de una condición pasada irreal es would have + participio." },
        { q: "If we had bought that house, we ___ rich now.", options: ["would be", "would have been", "will be"], answer: "would be", tip: "Now indica un resultado presente: es un condicional mixto con would + verbo." },
        { q: "If they ___ us, we would have helped.", options: ["had asked", "asked", "have asked"], answer: "had asked", tip: "Con would have en el resultado, la condición va en had + participio." },
        { q: "If I weren't so shy, I ___ to her at the party last night.", options: ["would have talked", "would talk", "had talked"], answer: "would have talked", tip: "Last night es pasado, así que el resultado es would have + participio." },
        { q: "We ___ have gone to the beach if it hadn't rained.", options: ["would", "will", "had"], answer: "would", tip: "El resultado del tercer condicional se forma con would have + participio." }
      ]
    },
    {
      id: "relative-clauses",
      title: "Oraciones de relativo (who, which, that, whose, where)",
      emoji: "🔗",
      explanation: `<p>Las <b>oraciones de relativo</b> dan más información sobre una persona, cosa o lugar.</p>
<table>
<tr><th>Pronombre</th><th>Se usa para</th><th>Ejemplo</th></tr>
<tr><td>who</td><td>personas</td><td>The man who called...</td></tr>
<tr><td>which</td><td>cosas y animales</td><td>The car which I bought...</td></tr>
<tr><td>that</td><td>personas o cosas (sin comas)</td><td>The book that I read...</td></tr>
<tr><td>whose</td><td>posesión (cuyo)</td><td>The girl whose dad is a pilot...</td></tr>
<tr><td>where</td><td>lugares</td><td>The city where I was born...</td></tr>
</table>
<p>Si la información es extra y va entre comas, no se usa <b>that</b>: <i>My car, which is old, still works</i>. Cuando el pronombre es objeto, se puede omitir: <i>The book (that) I read</i>.</p>
<p><b>Error típico:</b> traducir "que" como <b>what</b> ("The book what I read"). También es común repetir el pronombre: no "The man who I saw him", sino <i>The man who I saw</i>.</p>`,
      examples: [
        ["The woman who lives next door is a nurse.", "La mujer que vive al lado es enfermera."],
        ["This is the restaurant where we met.", "Este es el restaurante donde nos conocimos."],
        ["I have a friend whose mother is a singer.", "Tengo un amigo cuya mamá es cantante."],
        ["The shoes that I bought are too small.", "Los zapatos que compré me quedan chicos."],
        ["My phone, which is very old, still works.", "Mi teléfono, que es muy viejo, todavía funciona."]
      ],
      exercises: [
        { q: "The woman ___ lives next door is a nurse.", options: ["who", "which", "whose"], answer: "who", tip: "Para hablar de personas se usa who." },
        { q: "This is the house ___ I was born.", options: ["where", "which", "who"], answer: "where", tip: "Para lugares se usa where (donde)." },
        { q: "I have a friend ___ father is a pilot.", options: ["whose", "who", "who's"], answer: "whose", tip: "Whose indica posesión, como cuyo en español." },
        { q: "The phone ___ I bought last week is broken.", options: ["that", "who", "what"], answer: "that", tip: "Para cosas sin comas se usa that o which, nunca what." },
        { q: "My car, ___ is very old, still works well.", options: ["which", "that", "who"], answer: "which", tip: "Entre comas no se puede usar that; para cosas se usa which." },
        { q: "Do you know the man ___ is talking to Ana?", options: ["who", "which", "whose"], answer: "who", tip: "The man es una persona y es el sujeto, así que se usa who." }
      ]
    },
    {
      id: "wish-if-only",
      title: "Wish e if only",
      emoji: "🌠",
      explanation: `<p>Usamos <b>wish</b> e <b>if only</b> para expresar deseos o arrepentimientos. <b>If only</b> es más intenso, como "¡ojalá!". El tiempo verbal "retrocede" un paso.</p>
<table>
<tr><th>Situación</th><th>Estructura</th><th>Ejemplo</th></tr>
<tr><td>Deseo sobre el presente</td><td>wish + pasado simple</td><td>I wish I had more time.</td></tr>
<tr><td>Arrepentimiento del pasado</td><td>wish + had + participio</td><td>I wish I had studied more.</td></tr>
<tr><td>Queja o deseo de cambio</td><td>wish + would + verbo</td><td>I wish you would stop shouting.</td></tr>
</table>
<p>Con el verbo <b>be</b> se prefiere <b>were</b> para todas las personas: <i>I wish I were taller</i>. Para hablar de ti mismo no uses "I wish I would"; di <i>I wish I could</i>.</p>
<p><b>Error típico:</b> traducir "ojalá tenga" con presente: no digas "I wish I have a car", sino <i>I wish I had a car</i>. Para esperanzas reales sobre el futuro usa <b>hope</b>: <i>I hope you pass the exam</i>, no "I wish you pass".</p>`,
      examples: [
        ["I wish I spoke English fluently.", "Ojalá hablara inglés con fluidez."],
        ["If only I had more free time!", "¡Ojalá tuviera más tiempo libre!"],
        ["I wish I hadn't eaten so much.", "Ojalá no hubiera comido tanto."],
        ["She wishes she were taller.", "A ella le gustaría ser más alta."],
        ["I wish you would listen to me.", "Ojalá me escucharas."]
      ],
      exercises: [
        { q: "I wish I ___ a bigger house.", options: ["had", "have", "will have"], answer: "had", tip: "Para un deseo sobre el presente, wish va seguido de pasado simple." },
        { q: "If only I ___ to the doctor earlier!", options: ["had gone", "went", "go"], answer: "had gone", tip: "Para lamentar algo del pasado se usa had + participio." },
        { q: "I wish I ___ taller.", options: ["were", "am", "be"], answer: "were", tip: "Con wish se prefiere were para todas las personas." },
        { q: "I wish my neighbors ___ stop making so much noise.", options: ["would", "will", "can"], answer: "would", tip: "Para quejarte de algo que hacen otros se usa wish + would." },
        { q: "I ___ you have a great trip!", options: ["hope", "wish", "would"], answer: "hope", tip: "Para desear algo posible en el futuro se usa hope, no wish." },
        { q: "She wishes she ___ that mean comment yesterday.", options: ["hadn't made", "didn't make", "doesn't make"], answer: "hadn't made", tip: "Yesterday indica un arrepentimiento del pasado: hadn't + participio." }
      ]
    },
    {
      id: "inversion-formal",
      title: "Inversión y expresiones formales",
      emoji: "🎩",
      explanation: `<p>En inglés formal o para dar énfasis, algunas expresiones negativas o restrictivas van al <b>inicio</b> de la oración. Entonces se usa el <b>orden de pregunta</b>: auxiliar + sujeto + verbo. Esto se llama <b>inversión</b>.</p>
<table>
<tr><th>Normal</th><th>Con inversión</th></tr>
<tr><td>I have never seen such a view.</td><td>Never have I seen such a view.</td></tr>
<tr><td>She sings and she also dances.</td><td>Not only does she sing, but she also dances.</td></tr>
<tr><td>I had hardly arrived when it started to rain.</td><td>Hardly had I arrived when it started to rain.</td></tr>
<tr><td>I rarely eat out.</td><td>Rarely do I eat out.</td></tr>
</table>
<p>Si no hay auxiliar, agrega <b>do, does</b> o <b>did</b>, como en una pregunta. Fíjate que con <b>hardly</b> se usa <b>when</b>.</p>
<p><b>Error típico:</b> mantener el orden normal: no digas "Never I have seen", sino <i>Never have I seen</i>. Tampoco "Not only she sings": lo correcto es <i>Not only does she sing</i>. No te preocupes: en la conversación diaria el orden normal está perfecto; la inversión es para textos formales o para sonar dramático.</p>`,
      examples: [
        ["Never have I seen such a beautiful sunset.", "Nunca he visto un atardecer tan hermoso."],
        ["Not only is he smart, but he is also kind.", "No solo es inteligente, sino que también es amable."],
        ["Hardly had we sat down when the phone rang.", "Apenas nos habíamos sentado cuando sonó el teléfono."],
        ["Rarely do we see snow in this city.", "Rara vez vemos nieve en esta ciudad."],
        ["Not only did she win, but she also broke the record.", "No solo ganó, sino que también rompió el récord."]
      ],
      exercises: [
        { q: "Never ___ seen such a big dog.", options: ["have I", "I have", "I did"], answer: "have I", tip: "Con never al inicio, el auxiliar va antes del sujeto: have I." },
        { q: "Not only ___ she speak English, but she also speaks Chinese.", options: ["does", "is", "do"], answer: "does", tip: "Si la oración no tiene auxiliar, se agrega does para hacer la inversión." },
        { q: "Hardly had we arrived ___ it started to rain.", options: ["when", "than", "that"], answer: "when", tip: "La estructura correcta es hardly had... when." },
        { q: "Rarely ___ my kids eat vegetables without complaining.", options: ["do", "does", "are"], answer: "do", tip: "My kids equivale a they, así que la inversión usa do." },
        { q: "Not only ___ late, but he also forgot the tickets.", options: ["was he", "he was", "did he"], answer: "was he", tip: "Con el verbo be se invierte directamente: was he." },
        { q: "Never ___ I forget this day.", options: ["will", "I will", "I'll"], answer: "will", tip: "Con never al principio, el auxiliar will va antes del sujeto." }
      ]
    }
  ]
};
