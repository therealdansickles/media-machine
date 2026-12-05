// Fictional pilot bylines. The sample writing was created for this rehearsal.
export const writers = [
  {
    id: "festivals",
    benefit: "Festival dispatch archive and programmer interviews.",
    name: "Nina Vale",
    beat: "Festival dispatches",
    title: "The screening after the premiere",
    intro: "A dispatch from the quieter end of the festival calendar.",
    sample:
      "The premiere is the easy screening to fill. For the second one, try asking who in town has a reason to come twice. A local organizer who brings fifteen people and stays for the conversation may tell you more about a film’s future than a full row of industry badges. I’d leave that screening with two names: the person who brought the group, and the programmer willing to give them another night.",
  },
  {
    id: "sales",
    benefit: "Deal walkthroughs and rights-window breakdowns.",
    name: "Ellis Park",
    beat: "Sales & distribution",
    title: "What does a buyer actually get?",
    intro: "The rights, windows, and money behind an acquisition.",
    sample:
      "Two offers with the same advance can buy very different things. Put the territories in one column, the rights in a second, and the dates when each right returns in a third. Now imagine a museum calls next spring about a one-night screening. Can the filmmaker say yes? That small question makes the difference between the two offers much easier to see.",
  },
  {
    id: "nonfiction",
    benefit: "Subscriber interviews about documentary edits and participant review.",
    name: "June Arden",
    beat: "Documentary",
    title: "The scene you show your subject first",
    intro: "On the choices that shape nonfiction in the edit.",
    sample:
      "A filmmaker has one afternoon to show a participant a rough cut. I’d start with the scene whose meaning changed most in the edit. Let it play, then ask what happened immediately before and after the camera was rolling. Sometimes the missing piece is a sentence. Sometimes it is a whole other film. Either way, that conversation belongs on the editing schedule.",
  },
  {
    id: "exhibition",
    benefit: "Booking case studies and screening reports.",
    name: "Theo Bell",
    beat: "Exhibition",
    title: "Booking a second Thursday",
    intro: "Dispatches from the people who put films on screens.",
    sample:
      "The most interesting line on a screening report can be the one for walk-ups. A room full of invited guests tells an exhibitor one thing. A dozen people buying tickets at the door because a friend sent them tells another. In the morning I’d ask the theater to keep those numbers separate. That is where the conversation about a second Thursday begins.",
  },
  {
    id: "criticism",
    benefit: "Long-form criticism and the full close-reading archive.",
    name: "Imani Reed",
    beat: "Film criticism",
    title: "Stay for the empty room",
    intro: "Close readings for people who watch past the cut.",
    sample:
      "Imagine a dinner scene that ends three seconds after everyone leaves. For the first second we wait for someone to return. By the third, a crooked chair starts to look like evidence. Watch the scene again with the sound off. The room holds a different kind of argument when we can no longer hear the people who just left it.",
  },
  {
    id: "budgets",
    benefit: "Finishing-budget breakdowns and delivery cost notes.",
    name: "Alex Mora",
    beat: "Production finance",
    title: "The last line in the finishing budget",
    intro: "An independent producer’s view of what things cost.",
    sample:
      "Before calling a cut finished, ask who will make the second delivery. A festival, a broadcaster, and a distributor might ask for different files months apart. Put a name and a paid day beside the export, captions, and final quality check. An edit budget is easier to defend when the last line describes someone’s actual afternoon.",
  },
];
export const curatorPicks = ["festivals", "sales", "nonfiction"];
export const writerById = new Map(writers.map((w) => [w.id, w]));

export const projects = [
  { id: "finance", label: "Financing a film", picks: ["budgets", "sales", "nonfiction"] },
  { id: "festival", label: "Submitting to festivals", picks: curatorPicks },
  { id: "release", label: "Planning a release", picks: ["sales", "exhibition", "festivals"] },
];
