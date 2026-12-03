// Contenido de la app por niveles.
// Cada palabra: [inglés, español, frase de ejemplo en inglés]
// Para añadir palabras, copia una línea y cámbiala. Para un tema nuevo, copia un bloque { id, name, emoji, words }.

const LEVELS = {
  A1: {
    name: "Principiante",
    description: "Palabras básicas del día a día",
    topics: [
      {
        id: "familia", name: "Familia", emoji: "👨‍👩‍👧",
        words: [
          ["mother", "madre", "My mother is a teacher."],
          ["father", "padre", "My father works in a bank."],
          ["brother", "hermano", "I have one brother."],
          ["sister", "hermana", "My sister is ten years old."],
          ["son", "hijo", "Their son plays football."],
          ["daughter", "hija", "Her daughter likes music."],
          ["grandmother", "abuela", "My grandmother cooks very well."],
          ["husband", "esposo", "Her husband is from Mexico."],
        ],
      },
      {
        id: "comida", name: "Comida", emoji: "🍎",
        words: [
          ["apple", "manzana", "I eat an apple every day."],
          ["bread", "pan", "We buy bread in the morning."],
          ["water", "agua", "Can I have some water, please?"],
          ["milk", "leche", "The children drink milk."],
          ["chicken", "pollo", "We have chicken for dinner."],
          ["rice", "arroz", "I like rice with beans."],
          ["egg", "huevo", "She eats an egg for breakfast."],
          ["cheese", "queso", "This cheese is delicious."],
        ],
      },
      {
        id: "casa", name: "La casa", emoji: "🏠",
        words: [
          ["kitchen", "cocina", "Mom is in the kitchen."],
          ["bedroom", "dormitorio", "My bedroom is small."],
          ["bathroom", "baño", "Where is the bathroom?"],
          ["window", "ventana", "Please open the window."],
          ["door", "puerta", "Close the door, please."],
          ["table", "mesa", "The keys are on the table."],
          ["chair", "silla", "This chair is very comfortable."],
          ["bed", "cama", "I go to bed at ten."],
        ],
      },
    ],
  },

  A2: {
    name: "Básico",
    description: "Situaciones comunes: viajes, trabajo y salud",
    topics: [
      {
        id: "viajes", name: "Viajes", emoji: "✈️",
        words: [
          ["airport", "aeropuerto", "We arrived at the airport early."],
          ["ticket", "boleto", "I bought a ticket online."],
          ["luggage", "equipaje", "Your luggage is too heavy."],
          ["passport", "pasaporte", "Don't forget your passport."],
          ["suitcase", "maleta", "My suitcase is blue."],
          ["flight", "vuelo", "The flight was delayed two hours."],
          ["map", "mapa", "Let's look at the map."],
          ["beach", "playa", "We spent the day at the beach."],
        ],
      },
      {
        id: "trabajo", name: "Trabajo", emoji: "💼",
        words: [
          ["boss", "jefe", "My boss is very kind."],
          ["meeting", "reunión", "The meeting starts at nine."],
          ["salary", "salario", "She got a better salary."],
          ["office", "oficina", "I work in an office downtown."],
          ["schedule", "horario", "What is your work schedule?"],
          ["coworker", "compañero de trabajo", "My coworker helped me today."],
          ["job", "empleo", "He is looking for a new job."],
          ["hire", "contratar", "They want to hire two people."],
        ],
      },
      {
        id: "salud", name: "Salud", emoji: "🩺",
        words: [
          ["headache", "dolor de cabeza", "I have a terrible headache."],
          ["medicine", "medicina", "Take this medicine twice a day."],
          ["appointment", "cita", "I have a doctor's appointment tomorrow."],
          ["fever", "fiebre", "The baby has a fever."],
          ["cough", "tos", "This cough won't go away."],
          ["pharmacy", "farmacia", "The pharmacy closes at eight."],
          ["healthy", "sano", "Vegetables keep you healthy."],
          ["rest", "descansar", "You need to rest this weekend."],
        ],
      },
    ],
  },

  B1: {
    name: "Intermedio",
    description: "Verbos irregulares, phrasal verbs y emociones",
    topics: [
      {
        id: "irregulares", name: "Verbos irregulares (pasado)", emoji: "🔁",
        words: [
          ["went", "fui / fue (go)", "We went to the cinema last night."],
          ["bought", "compré / compró (buy)", "She bought a new phone."],
          ["thought", "pensé / pensó (think)", "I thought you were at home."],
          ["brought", "traje / trajo (bring)", "He brought flowers for his mother."],
          ["taught", "enseñé / enseñó (teach)", "My father taught me to drive."],
          ["forgot", "olvidé / olvidó (forget)", "I forgot my keys again."],
          ["began", "comencé / comenzó (begin)", "The movie began at seven."],
          ["caught", "atrapé / atrapó (catch)", "The dog caught the ball."],
        ],
      },
      {
        id: "phrasal", name: "Phrasal verbs", emoji: "🧩",
        words: [
          ["give up", "rendirse", "Never give up on your dreams."],
          ["look after", "cuidar", "Can you look after my cat?"],
          ["find out", "averiguar", "I need to find out the truth."],
          ["get along", "llevarse bien", "I get along with my neighbors."],
          ["run out of", "quedarse sin", "We run out of milk every week."],
          ["put off", "posponer", "Don't put off your homework."],
          ["turn down", "rechazar", "She decided to turn down the offer."],
          ["come up with", "ocurrírsele (una idea)", "We need to come up with a plan."],
        ],
      },
      {
        id: "emociones", name: "Emociones", emoji: "💭",
        words: [
          ["proud", "orgulloso", "I am proud of my children."],
          ["worried", "preocupado", "She looks worried about the exam."],
          ["embarrassed", "avergonzado (¡no embarazada!)", "I felt embarrassed when I fell."],
          ["disappointed", "decepcionado", "He was disappointed with the results."],
          ["grateful", "agradecido", "I am grateful for your help."],
          ["jealous", "celoso", "My little brother is jealous of the baby."],
          ["relieved", "aliviado", "We were relieved to hear the news."],
          ["overwhelmed", "abrumado", "I feel overwhelmed with work."],
        ],
      },
    ],
  },

  B2: {
    name: "Intermedio alto",
    description: "Expresiones, negocios y falsos amigos",
    topics: [
      {
        id: "idioms", name: "Expresiones idiomáticas", emoji: "💬",
        words: [
          ["break the ice", "romper el hielo", "A good joke can break the ice."],
          ["piece of cake", "pan comido", "The test was a piece of cake."],
          ["hit the books", "ponerse a estudiar", "I have to hit the books tonight."],
          ["under the weather", "indispuesto", "I'm feeling a bit under the weather."],
          ["cost an arm and a leg", "costar un ojo de la cara", "That car must cost an arm and a leg."],
          ["once in a blue moon", "muy de vez en cuando", "We eat out once in a blue moon."],
          ["call it a day", "dar por terminado el día", "Let's call it a day and go home."],
          ["the last straw", "la gota que colmó el vaso", "Losing my keys was the last straw."],
        ],
      },
      {
        id: "negocios", name: "Negocios", emoji: "📈",
        words: [
          ["deadline", "fecha límite", "The deadline is next Friday."],
          ["negotiate", "negociar", "We need to negotiate a better price."],
          ["revenue", "ingresos", "Our revenue grew last year."],
          ["stakeholder", "parte interesada", "Every stakeholder must approve the plan."],
          ["outsource", "subcontratar", "Many companies outsource customer support."],
          ["growth", "crecimiento", "The company expects strong growth."],
          ["launch", "lanzar", "They will launch the product in May."],
          ["feedback", "retroalimentación", "Thanks for your honest feedback."],
        ],
      },
      {
        id: "falsos", name: "Falsos amigos", emoji: "⚠️",
        words: [
          ["actually", "en realidad", "Actually, I don't like coffee."],
          ["eventually", "finalmente", "He eventually found a job."],
          ["library", "biblioteca", "I borrowed this book from the library."],
          ["sensible", "sensato", "That is a sensible decision."],
          ["realize", "darse cuenta", "I didn't realize it was so late."],
          ["carpet", "alfombra", "The carpet in the living room is new."],
          ["assist", "ayudar", "Can I assist you with anything?"],
          ["exit", "salida", "The exit is on the left."],
        ],
      },
    ],
  },
};

const LEVEL_ORDER = ["A1", "A2", "B1", "B2"];
