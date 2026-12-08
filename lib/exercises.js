// Single source of truth for the exercises hosted by this site.
//
// The home page reads this list to build its menu, and each entry's `slug`
// matches a folder under `app/<slug>/` that renders the exercise.
//
// To add a new exercise:
//   1. Create `app/<slug>/exercise.js` and paste in your exercise component
//      (a "use client" React component with a default export).
//   2. Create `app/<slug>/page.js` as a thin wrapper (copy an existing one and
//      change the import and the metadata title).
//   3. Add an entry below with the same slug, plus a title and description.
//
// Keep the order here as the order you want exercises to appear in the menu.
export const exercises = [
  {
    slug: "flow-of-funds",
    title: "Flow of funds",
    description:
      "Drag four labels onto a diagram to show how money moves from savers to firms, both indirectly through a bank and directly through financial markets.",
  },
  {
    slug: "types-of-concern",
    title: "Market failure, competition or equity?",
    description:
      "For four societal issues, decide whether each is primarily a market failure, a competition concern or an equity concern, then check your answers.",
  },
  {
    slug: "production-function",
    title: "Manipulating a production function",
    description:
      "For a Cobb-Douglas production function, predict how output and the marginal products of labour and capital change as you vary the inputs, then watch a worked feedback presentation.",
  },
  {
    slug: "bakery-priorities",
    title: "Ranking a bakery's priorities",
    description:
      "Drag five possible actions into a priority order for a village bakery facing a cost-of-living crisis, then compare your ranking with a suggested order and feedback.",
  },
  {
    slug: "market-competition",
    title: "How competitive is each market?",
    description:
      "A poll: rate five real markets on a scale from 1 (perfect competition) to 5 (monopoly), then read a discussion of the factors that shape each one.",
  },
  {
    slug: "split-or-steal",
    title: "Split or steal",
    description:
      "In a classic split-or-steal prisoners' dilemma, tick the outcomes you think are Nash equilibria of the one-shot game, then check your answers.",
  },
  {
    slug: "bpes-price-discrimination-types",
    title: "Types of price discrimination",
    description:
      "For four everyday examples, identify the type of price discrimination (first, second or third degree) and whether it raises a consumer welfare concern, then check your answers.",
  },
  {
    slug: "bpes-price-discrimination",
    title: "When is price discrimination feasible?",
    description:
      "For each market condition, decide whether it would make profitable price discrimination feasible or not feasible, then check your answers against the four conditions.",
  },
  {
    slug: "bpes-nudging-flood-protection",
    title: "Nudging flood protection",
    description:
      "For three behavioural policies, choose how much positive change you would expect in households protecting their homes from flooding, then check your answers.",
  },
  {
    slug: "bpes-income-and-demand",
    title: "Income and demand",
    description:
      "You have won the lottery: decide whether your demand for each product would go up, down or stay the same, then read about normal, inferior and luxury goods.",
  },
  {
    slug: "mm8-2-1-communications-objectives",
    title: "Setting communications objectives",
    description:
      "For each advert, choose its objective (inform, persuade or remind) and its communication task in the AIDA model (attention, interest, desire or action).",
  },
  {
    slug: "mm4-4-positioning",
    title: "Positioning map",
    description:
      "Drag each car manufacturer onto a positioning map (sporty to conservative and affordable to exclusive), then compare your map with a suggested solution.",
  },
  {
    slug: "mm6-3-product",
    title: "Rating service quality",
    description:
      "Rate a company of your choice on the five SERVQUAL dimensions of service quality, from 1 (low) to 5 (high).",
  },
  {
    slug: "me10-7-international-balances",
    title: "International balances",
    description:
      "Drag each definition into the right place in a table of international balances, showing which term it relates to and whether it is on the plus or minus side.",
  },
  {
    slug: "me10-4-who-gains-from-trade",
    title: "Who gains from trade?",
    description:
      "Sort groups into winners, losers or those who may not be affected by trade, then read the feedback on who tends to gain and lose.",
  },
  {
    slug: "me9-2-what-is-money",
    title: "What is money?",
    description:
      "A quick poll: for a list of items, decide whether each definitely counts as money, maybe counts as money or probably doesn't.",
  },
  {
    slug: "me7-3-components-of-gdp",
    title: "Components of GDP",
    description:
      "Drag each category into the right place in a table of the three ways of measuring GDP: the expenditure, income and output measures.",
  },
  {
    slug: "me6-8-extensive-form",
    title: "Games in extensive form",
    description:
      "Drag the labels onto a game tree to build a game in extensive form, with 'Letters' moving first and 'Numbers' moving second.",
  },
  {
    slug: "me6-3-game-theory",
    title: "Setting up a payoff matrix",
    description:
      "Drag each strategy and payoff into the right place in a game theory matrix, with GM as the row player and its payoff written first.",
  },
  {
    slug: "history-of-ai",
    title: "History of AI",
    description:
      "Explore an interactive timeline of the key milestones in the development of artificial intelligence, from early neural networks to today.",
  },
  {
    slug: "knowledge-check",
    title: "AI foundations knowledge check",
    description:
      "Test your understanding of some landmark moments in the history of AI with a short set of multiple-choice questions and instant feedback.",
  },
];

// Helper used by exercise pages to look up their own metadata by slug.
export function getExercise(slug) {
  return exercises.find((exercise) => exercise.slug === slug);
}
