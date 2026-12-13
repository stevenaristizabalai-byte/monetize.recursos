import { DEFAULT_TOGGLES, type ResourceInput } from './resource';

/** Recurso de ejemplo (el del diseño). Se usa para sembrar el modo local. */
export const SAMPLE_RESOURCE: ResourceInput = {
  keyword: 'CLAUDE',
  slug: 'claude-code',
  title: 'Claude Code desde cero',
  description: 'Aprende a construir proyectos reales con inteligencia artificial, paso a paso.',
  eyebrow: 'Guía práctica',
  duration: '45 minutos',
  level: 'Nivel: Principiante',
  videoUrl: '',
  videoThumb: null,
  learnTitle: 'Lo que aprenderás',
  learn: [
    { id: 'l1', text: 'Instalar y configurar Claude Code' },
    { id: 'l2', text: 'Darle contexto a tu proyecto con CLAUDE.md' },
    { id: 'l3', text: 'Crear funcionalidades con instrucciones claras' },
    { id: 'l4', text: 'Encontrar y corregir errores paso a paso' },
  ],
  checklistTitle: 'Checklist para empezar',
  checklist: [
    { id: 'i1', text: 'Instalar Claude Code', detail: 'Sigue los pasos de instalación del video y comprueba que el comando claude funcione en tu terminal.' },
    { id: 'i2', text: 'Abrir tu proyecto en la terminal', detail: 'Entra a la carpeta de tu proyecto y escribe claude para empezar a trabajar.' },
    { id: 'i3', text: 'Crear el archivo CLAUDE.md', detail: 'Este archivo le explica a Claude Code qué hace tu proyecto, cómo se ejecuta y qué reglas debe seguir.' },
    { id: 'i4', text: 'Pedir tu primera funcionalidad', detail: 'Describe con claridad lo que quieres construir y pide un plan antes de que escriba código.' },
  ],
  modules: [
    {
      id: 'm1',
      title: 'Instala Claude Code',
      body: 'Instala Claude Code en tu computadora y conéctalo con tu cuenta.\nAl terminar, abre la terminal dentro de la carpeta de tu proyecto.',
      tipTitle: 'Antes de continuar',
      tipText: 'Revisa que el comando claude responda en tu terminal. Si no aparece, cierra y vuelve a abrir la terminal.',
      prompts: [],
    },
    {
      id: 'm2',
      title: 'Configura tu proyecto',
      body: 'Pide a Claude Code que analice tu proyecto y cree el archivo CLAUDE.md con el contexto que necesita para trabajar contigo.',
      tipTitle: 'Sugerencia',
      tipText: 'Actualiza tu CLAUDE.md cada vez que cambies algo importante en tu proyecto.',
      prompts: [
        {
          id: 'q1',
          intro: '',
          title: 'Configurar un proyecto',
          body: 'Actúa como un desarrollador senior. Analiza este repositorio y crea un archivo CLAUDE.md con el propósito del proyecto, los comandos para ejecutarlo y las convenciones de código.',
        },
      ],
    },
    {
      id: 'm3',
      title: 'Crea y mejora tu código',
      body: 'Pide tu primera funcionalidad y aprende a corregir errores paso a paso.',
      tipTitle: 'Revísalo antes de seguir',
      tipText: 'Lee el plan que te propone Claude Code antes de aprobarlo. Es más fácil corregir una idea que un código ya escrito.',
      prompts: [
        {
          id: 'q2',
          intro: '',
          title: 'Crear una funcionalidad',
          body: 'Quiero agregar [DESCRIBE LA FUNCIONALIDAD]. Antes de escribir código, propón un plan con los archivos que vas a modificar. Espera mi aprobación y luego impleméntalo paso a paso.',
        },
        {
          id: 'q3',
          intro: 'Si aparece un error, pega el mensaje completo donde dice [PEGA EL ERROR].',
          title: 'Depurar y mejorar código',
          body: 'Este es el error que obtengo: [PEGA EL ERROR]. Encuentra la causa, explícamela en dos frases y corrige el código sin romper lo que ya funciona.',
        },
      ],
    },
  ],
  conTitle: '¡Terminaste la guía!',
  conText:
    'Ya tienes Claude Code instalado, tu proyecto configurado y sabes cómo pedir tu primera funcionalidad. El siguiente paso es practicar con un proyecto propio.',
  fixTitle: '¿Algo salió mal?',
  fixText:
    'Vuelve a ver el video en la parte donde te quedaste y revisa la nota al final de cada módulo. Si sigues con dudas, escríbenos en el grupo de WhatsApp.',
  ctaTitle: '¿Quieres aprender más?',
  ctaText:
    'Únete a nuestra lista de espera para la comunidad de aprendizaje en IA y negocios digitales y descubre nuevos recursos, herramientas y talleres en vivo para construir tu futuro con IA.',
  ctaKicker: '¡Sé de los primeros en acceder a Monetize!',
  ctaImage: null,
  ctaVideoUrl: '',
  waText: 'Unirme al grupo de WhatsApp',
  waUrl: '',
  communityText: 'Entrar a la comunidad de Monetize',
  communityUrl: '',
  joinText: 'Unirme',
  joinUrl: '',
  downloadTitle: 'Descarga la guía',
  downloadText: 'Llévatela en PDF para tenerla siempre a mano.',
  downloadBtnText: 'Descargar guía',
  downloadUrl: '',
  footerText: 'Creado por Steven Aristizabal, Founder de Monetize',
  toggles: { ...DEFAULT_TOGGLES },
};
