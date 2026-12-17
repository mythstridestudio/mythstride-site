import type { PublicLocale } from "@/lib/locales";
import type { LocalizedPageContent } from "@/content/pages";

export const guideSlugs = ["running-rpg", "gamified-fitness", "virtual-running-medals"] as const;
export type GuideSlug = (typeof guideSlugs)[number];

export const guidePages: Record<PublicLocale, Record<GuideSlug, LocalizedPageContent>> = {
  "pt-BR": {
    "running-rpg": {
      "eyebrow": "GUIA DE CORRIDA",
      "title": "O que é um RPG de corrida?",
      "seoTitle": "RPG de corrida: como transformar quilômetros em aventura | MythStride",
      "summary": "Entenda como um jogo de corrida conecta atividades reais, experiência, níveis, missões e recompensas.",
      "sections": [
        {
          "title": "Corrida real, progressão virtual",
          "paragraphs": [
            "Um RPG de corrida combina o registro de atividades físicas com sistemas de evolução de personagem. Em vez de apenas guardar a distância e o ritmo, o jogo usa atividades elegíveis para avançar uma aventura. A corrida acontece no mundo real; as consequências aparecem no jogo."
          ]
        },
        {
          "title": "Como funciona no MythStride",
          "paragraphs": [
            "Em Elyndor, a distância elegível contribui para XP, missões e batalhas contra chefes. Equipamentos e conquistas representam o progresso do jogador. A atividade passa pelas regras de elegibilidade antes de gerar recompensas."
          ]
        },
        {
          "title": "O que procurar em um aplicativo",
          "paragraphs": [
            "Confira se o aplicativo funciona no seu celular, como registra ou importa corridas e quais atividades contam para a progressão. Verifique se o jogo oferece objetivos que combinam com sua rotina, sem exigir que você corra além do que considera adequado."
          ]
        },
        {
          "title": "Como começar",
          "paragraphs": [
            "Baixe o MythStride para iOS ou Android, confira as opções de registro e acompanhe o resultado da sua primeira corrida elegível. Você pode descobrir os recursos e as regras no aplicativo."
          ]
        },
        {
          "title": "Exemplo: o que acontece depois de correr 5 km?",
          "paragraphs": [
            "Uma corrida elegível de 5 km representa cinco quilômetros registrados no histórico e pode gerar progresso de personagem, missões e dano contra chefes. A recompensa depende das regras do jogo; a mesma atividade não deve ser contabilizada duas vezes. O objetivo é fazer a aventura avançar junto com a sua rotina, não disputar velocidade em todas as corridas."
          ]
        },
        {
          "title": "Qual a diferença entre um RPG e um aplicativo de corrida tradicional?",
          "paragraphs": [
            "Um rastreador esportivo costuma priorizar ritmo, distância, rotas e análise de desempenho. Um RPG acrescenta objetivos de jogo, evolução e recompensas virtuais. O MythStride combina registro de corrida com esses elementos. Confira as opções de integração do seu dispositivo antes de depender da sincronização."
          ]
        }
      ]
    },
    "gamified-fitness": {
      "eyebrow": "GUIA DE CORRIDA",
      "title": "Como gamificar suas corridas",
      "seoTitle": "Gamificação na corrida: metas, XP e motivação | MythStride",
      "summary": "Conheça formas de usar metas, recompensas e jogos para tornar sua rotina de corrida mais interessante.",
      "sections": [
        {
          "title": "Transforme a rotina em pequenas metas",
          "paragraphs": [
            "Gamificação é o uso de elementos de jogos em atividades que não são jogos por natureza. Uma meta semanal, uma conquista por consistência ou uma missão podem tornar o progresso mais visível. Escolha objetivos que façam sentido para a sua rotina."
          ]
        },
        {
          "title": "Recompensas que mostram evolução",
          "paragraphs": [
            "XP e níveis funcionam como registros de evolução dentro de um jogo. No MythStride, corridas elegíveis também contribuem para missões e batalhas. Isso oferece um objetivo virtual adicional ao registro esportivo."
          ]
        },
        {
          "title": "Use a comunidade sem comparar tudo",
          "paragraphs": [
            "Grupos, desafios e rankings podem criar oportunidades de interação. Compare resultados apenas quando as regras e as atividades forem compatíveis. Priorize objetivos pessoais e respeite seus períodos de descanso."
          ]
        },
        {
          "title": "Escolha o tipo de experiência",
          "paragraphs": [
            "Um aplicativo de registro esportivo pode enfatizar métricas. Um RPG de corrida acrescenta narrativa e evolução do personagem. Você pode escolher a experiência que mais combina com o motivo pelo qual corre."
          ]
        },
        {
          "title": "Três formas de gamificação na prática",
          "paragraphs": [
            "Um desafio de distância oferece uma meta clara; uma conquista de consistência valoriza o hábito; um RPG usa o progresso para desbloquear etapas de uma aventura. Escolha um formato que valorize o esforço e não apenas a comparação com outras pessoas."
          ],
          "bullets": [
            "Defina uma meta compatível com sua rotina.",
            "Acompanhe o progresso acumulado e ajuste a meta quando necessário.",
            "Celebre a consistência, sem compensar dias de descanso com esforço excessivo."
          ]
        }
      ]
    },
    "virtual-running-medals": {
      "eyebrow": "GUIA DE EVENTOS",
      "title": "Como funcionam corridas virtuais com medalhas",
      "seoTitle": "Corridas virtuais com medalhas digitais e físicas | MythStride",
      "summary": "Saiba como funcionam os desafios de distância, as regras de participação e as diferentes formas de receber medalhas.",
      "sections": [
        {
          "title": "O que é uma corrida virtual?",
          "paragraphs": [
            "Em uma corrida virtual, a atividade é realizada no local escolhido pelo participante, conforme as regras do organizador. O desafio pode exigir uma única atividade ou permitir acumular distância durante um período definido."
          ]
        },
        {
          "title": "Medalha digital e medalha física",
          "paragraphs": [
            "A medalha digital registra uma conquista no aplicativo. Uma medalha física é um item separado e pode ter condições de compra, produção e envio. Nem todo evento oferece uma medalha física."
          ]
        },
        {
          "title": "O que verificar antes de participar",
          "paragraphs": [
            "Consulte distância, período, tipos de atividade aceitos, critérios de validação e recompensas. Se houver medalha física, verifique preço, frete, disponibilidade e eventuais requisitos mínimos de produção."
          ]
        },
        {
          "title": "Eventos no MythStride",
          "paragraphs": [
            "O MythStride conecta desafios de corrida a objetivos e recompensas de RPG. Veja os detalhes de cada evento no aplicativo antes de participar; atividades elegíveis são contabilizadas conforme as regras aplicáveis."
          ]
        },
        {
          "title": "Exemplo de desafio acumulado de 50 km",
          "paragraphs": [
            "Em um desafio hipotético que permite acumular distância, cinco corridas elegíveis de 10 km podem completar a meta de 50 km. Se o regulamento exigir uma atividade única, essa divisão não será válida. Verifique o período, a modalidade aceita e como o aplicativo valida os registros."
          ]
        },
        {
          "title": "Como encontrar os eventos e as medalhas do MythStride",
          "paragraphs": [
            "Abra a área de eventos no aplicativo para consultar as provas disponíveis, metas e recompensas. A conclusão de um desafio digital não garante automaticamente o envio de uma medalha física. Confira as condições específicas antes de comprar ou pagar frete."
          ]
        }
      ]
    }
  },
  "en": {
    "running-rpg": {
      "eyebrow": "RUNNING GUIDE",
      "title": "What is a running RPG?",
      "seoTitle": "Running RPG: turn real-world miles into adventure | MythStride",
      "summary": "Learn how a running game connects real activities with experience points, levels, quests and rewards.",
      "sections": [
        {
          "title": "Real runs, virtual progression",
          "paragraphs": [
            "A running RPG combines physical activity tracking with character progression. Rather than only saving distance and pace, it uses eligible activities to move an adventure forward. The running happens in the real world; the consequences appear in the game."
          ]
        },
        {
          "title": "How MythStride works",
          "paragraphs": [
            "In Elyndor, eligible distance contributes to XP, quests and boss battles. Equipment and achievements represent player progress. Activities are assessed against eligibility rules before rewards are granted."
          ]
        },
        {
          "title": "What to look for in an app",
          "paragraphs": [
            "Check device compatibility, activity recording and import options, and which activities qualify for game progression. Look for objectives that fit your routine without encouraging you to run beyond what is appropriate for you."
          ]
        },
        {
          "title": "Getting started",
          "paragraphs": [
            "Download MythStride for iOS or Android, check recording options and follow the results of your first eligible run. Explore the features and rules inside the app."
          ]
        },
        {
          "title": "Example: what happens after a 5 km run?",
          "paragraphs": [
            "An eligible 5 km run records five kilometers and may advance character progression, quests and boss encounters. Rewards depend on game rules, and the same activity should not count twice. The goal is to progress alongside your routine, not to race every session."
          ]
        },
        {
          "title": "Running RPG versus a traditional running tracker",
          "paragraphs": [
            "A sports tracker typically focuses on pace, distance, routes and performance analysis. A running RPG adds objectives, character development and virtual rewards. MythStride combines run tracking with these elements. Check your device's integration options before relying on imported activities."
          ]
        }
      ]
    },
    "gamified-fitness": {
      "eyebrow": "RUNNING GUIDE",
      "title": "How to gamify your running routine",
      "seoTitle": "Gamified fitness for runners: goals, XP and motivation | MythStride",
      "summary": "Explore ways to use goals, rewards and game mechanics to make a running routine more engaging.",
      "sections": [
        {
          "title": "Turn your routine into small goals",
          "paragraphs": [
            "Gamification applies game elements to activities outside games. A weekly target, a consistency achievement or a quest can make progress more visible. Choose objectives that fit your routine."
          ]
        },
        {
          "title": "Rewards that represent progress",
          "paragraphs": [
            "XP and levels track advancement inside a game. In MythStride, eligible runs also contribute to quests and boss battles, adding a virtual objective to activity tracking."
          ]
        },
        {
          "title": "Use community without comparing everything",
          "paragraphs": [
            "Groups, challenges and rankings can create opportunities to interact. Compare results only where rules and activities are compatible. Prioritize personal goals and respect rest periods."
          ]
        },
        {
          "title": "Choose the experience you prefer",
          "paragraphs": [
            "A sports tracking app may emphasize metrics. A running RPG adds story and character progression. Choose the experience that best fits your reasons for running."
          ]
        },
        {
          "title": "Three practical ways to gamify running",
          "paragraphs": [
            "Distance challenges provide a defined target, consistency achievements recognize habits, and RPGs use progress to advance an adventure. Choose a format that rewards effort rather than only comparisons with other people."
          ],
          "bullets": [
            "Choose a target that suits your routine.",
            "Review accumulated progress and adjust when necessary.",
            "Celebrate consistency without compensating for rest days with excessive effort."
          ]
        }
      ]
    },
    "virtual-running-medals": {
      "eyebrow": "EVENT GUIDE",
      "title": "How virtual runs with medals work",
      "seoTitle": "Virtual running challenges with digital and physical medals | MythStride",
      "summary": "Learn about distance challenges, participation rules and the difference between digital and physical medals.",
      "sections": [
        {
          "title": "What is a virtual run?",
          "paragraphs": [
            "In a virtual run, participants complete an activity at a location they choose, subject to the organizer's rules. A challenge may require a single activity or allow distance to accumulate over a defined period."
          ]
        },
        {
          "title": "Digital versus physical medals",
          "paragraphs": [
            "A digital medal records an achievement in the app. A physical medal is a separate item that may have purchase, production and shipping conditions. Not every event offers a physical medal."
          ]
        },
        {
          "title": "What to check before joining",
          "paragraphs": [
            "Review the distance, dates, accepted activity types, validation rules and rewards. If there is a physical medal, check pricing, shipping, availability and any minimum production requirements."
          ]
        },
        {
          "title": "Events in MythStride",
          "paragraphs": [
            "MythStride connects running challenges with RPG objectives and rewards. Review each event in the app before joining; eligible activities count according to the applicable rules."
          ]
        },
        {
          "title": "Example: a cumulative 50 km challenge",
          "paragraphs": [
            "In a hypothetical challenge that allows distance to accumulate, five eligible 10 km runs can complete a 50 km target. If the rules require one activity, splitting the distance will not qualify. Check the dates, accepted activity types and validation process."
          ]
        },
        {
          "title": "Finding MythStride events and medals",
          "paragraphs": [
            "Open the app's events section to review available challenges, goals and rewards. Completing a digital challenge does not automatically guarantee delivery of a physical medal. Check the specific conditions before paying for an item or shipping."
          ]
        }
      ]
    }
  },
  "es": {
    "running-rpg": {
      "eyebrow": "GUÍA DE CARRERA",
      "title": "¿Qué es un RPG de carrera?",
      "seoTitle": "RPG de carrera: convierte kilómetros en aventura | MythStride",
      "summary": "Descubre cómo un juego de carrera conecta actividades reales con experiencia, niveles, misiones y recompensas.",
      "sections": [
        {
          "title": "Carreras reales, progreso virtual",
          "paragraphs": [
            "Un RPG de carrera combina el registro de actividad física con la evolución de un personaje. Además de guardar distancia y ritmo, utiliza actividades elegibles para avanzar en una aventura. Corres en el mundo real y el resultado aparece en el juego."
          ]
        },
        {
          "title": "Cómo funciona MythStride",
          "paragraphs": [
            "En Elyndor, la distancia elegible contribuye a XP, misiones y batallas contra jefes. El equipo y los logros representan el progreso. Las actividades se evalúan según las reglas de elegibilidad antes de conceder recompensas."
          ]
        },
        {
          "title": "Qué buscar en una aplicación",
          "paragraphs": [
            "Comprueba la compatibilidad con tu dispositivo, las opciones de registro e importación y qué actividades cuentan para el progreso. Elige objetivos adecuados para tu rutina."
          ]
        },
        {
          "title": "Cómo empezar",
          "paragraphs": [
            "Descarga MythStride para iOS o Android, revisa las opciones de registro y consulta el resultado de tu primera carrera elegible. Explora las funciones y reglas en la aplicación."
          ]
        },
        {
          "title": "Ejemplo: ¿qué ocurre después de correr 5 km?",
          "paragraphs": [
            "Una carrera elegible de 5 km registra cinco kilómetros y puede contribuir al progreso del personaje, las misiones y las batallas contra jefes. Las recompensas dependen de las reglas y la misma actividad no debe contabilizarse dos veces. El objetivo es avanzar con tu rutina, no competir en cada sesión."
          ]
        },
        {
          "title": "Diferencia entre un RPG y una aplicación de registro deportivo",
          "paragraphs": [
            "Una aplicación deportiva suele centrarse en ritmo, distancia, rutas y análisis del rendimiento. Un RPG añade objetivos de juego, evolución y recompensas virtuales. MythStride combina ambos conceptos. Comprueba las opciones de integración de tu dispositivo antes de depender de la importación de actividades."
          ]
        }
      ]
    },
    "gamified-fitness": {
      "eyebrow": "GUÍA DE CARRERA",
      "title": "Cómo gamificar tu rutina de carrera",
      "seoTitle": "Gamificación de la carrera: objetivos, XP y motivación | MythStride",
      "summary": "Descubre cómo utilizar objetivos, recompensas y mecánicas de juego para hacer más interesante tu rutina.",
      "sections": [
        {
          "title": "Convierte la rutina en pequeños objetivos",
          "paragraphs": [
            "La gamificación aplica elementos de juego a actividades que no son juegos. Un objetivo semanal, un logro de constancia o una misión pueden hacer visible el progreso. Elige objetivos que se adapten a tu rutina."
          ]
        },
        {
          "title": "Recompensas que muestran progreso",
          "paragraphs": [
            "Los XP y niveles registran el avance dentro de un juego. En MythStride, las carreras elegibles también contribuyen a misiones y batallas contra jefes, añadiendo un objetivo virtual al registro deportivo."
          ]
        },
        {
          "title": "Comparte sin comparar todo",
          "paragraphs": [
            "Los grupos, desafíos y clasificaciones ofrecen oportunidades de interacción. Compara resultados solo cuando las reglas y actividades sean compatibles. Prioriza los objetivos personales y respeta el descanso."
          ]
        },
        {
          "title": "Elige tu experiencia",
          "paragraphs": [
            "Una aplicación deportiva puede centrarse en las métricas. Un RPG de carrera añade narrativa y evolución del personaje. Elige la experiencia que mejor se ajuste a tus razones para correr."
          ]
        },
        {
          "title": "Tres formas prácticas de gamificar la carrera",
          "paragraphs": [
            "Los desafíos de distancia ofrecen una meta, los logros de constancia reconocen el hábito y los RPG utilizan el progreso para avanzar en una aventura. Elige una experiencia que valore el esfuerzo y no solo la comparación con otras personas."
          ],
          "bullets": [
            "Elige una meta adecuada para tu rutina.",
            "Revisa el progreso acumulado y ajusta la meta cuando sea necesario.",
            "Celebra la constancia sin compensar los días de descanso con un esfuerzo excesivo."
          ]
        }
      ]
    },
    "virtual-running-medals": {
      "eyebrow": "GUÍA DE EVENTOS",
      "title": "Cómo funcionan las carreras virtuales con medallas",
      "seoTitle": "Carreras virtuales con medallas digitales y físicas | MythStride",
      "summary": "Conoce los desafíos de distancia, las reglas de participación y las diferencias entre medallas digitales y físicas.",
      "sections": [
        {
          "title": "¿Qué es una carrera virtual?",
          "paragraphs": [
            "En una carrera virtual, el participante realiza la actividad en el lugar que elige, según las reglas del organizador. El desafío puede exigir una sola actividad o permitir acumular distancia durante un período definido."
          ]
        },
        {
          "title": "Medallas digitales y físicas",
          "paragraphs": [
            "Una medalla digital registra un logro en la aplicación. Una medalla física es un artículo separado que puede tener condiciones de compra, producción y envío. No todos los eventos ofrecen medallas físicas."
          ]
        },
        {
          "title": "Qué comprobar antes de participar",
          "paragraphs": [
            "Revisa la distancia, las fechas, los tipos de actividad aceptados, las reglas de validación y las recompensas. Si hay medalla física, comprueba el precio, el envío, la disponibilidad y los requisitos mínimos de producción."
          ]
        },
        {
          "title": "Eventos en MythStride",
          "paragraphs": [
            "MythStride conecta los desafíos de carrera con objetivos y recompensas de RPG. Consulta cada evento en la aplicación antes de participar; las actividades elegibles cuentan según las reglas aplicables."
          ]
        },
        {
          "title": "Ejemplo: un desafío acumulado de 50 km",
          "paragraphs": [
            "En un desafío hipotético que permite acumular distancia, cinco carreras elegibles de 10 km pueden completar 50 km. Si las reglas exigen una sola actividad, dividir la distancia no será válido. Revisa las fechas, las modalidades aceptadas y el proceso de validación."
          ]
        },
        {
          "title": "Cómo encontrar eventos y medallas de MythStride",
          "paragraphs": [
            "Abre la sección de eventos de la aplicación para consultar los desafíos disponibles, objetivos y recompensas. Completar un desafío digital no garantiza automáticamente el envío de una medalla física. Comprueba las condiciones antes de pagar por un artículo o su envío."
          ]
        }
      ]
    }
  }
};
