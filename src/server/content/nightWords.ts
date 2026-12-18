/**
 * The Night Log's words: one pair per night, cycling after the last. Server-only, so the answers
 * never reach the browser before a player finds them. Answers are A–Z, 4 to 10 letters.
 *
 * Night N uses pair (N - 1) % NIGHT_PAIRS.length. To add nights, append to both lists.
 */
export type NightWord = {
  prompt: string;
  answer: string;
  fact: string;
};

/**
 * Word I, "The Body": easy, everyday questions about the human body (what Victor is putting
 * together), each with a fact worth remembering.
 */
const BODY: NightWord[] = [
  {
    prompt: 'Which organ pumps blood around the body?',
    answer: 'HEART',
    fact: 'An adult heart beats about 100,000 times a day: some 2.5 billion times in a lifetime.',
  },
  {
    prompt: 'Which two organs fill with air every time you breathe in?',
    answer: 'LUNGS',
    fact: 'Your left lung is a little smaller than your right, to make room for your heart.',
  },
  {
    prompt: 'What is the largest organ of the human body?',
    answer: 'SKIN',
    fact: 'You shed tens of thousands of skin cells every minute, and new ones keep growing beneath.',
  },
  {
    prompt: 'Which organ do you use for thinking and memory?',
    answer: 'BRAIN',
    fact: 'The brain is about 2% of your weight but uses about 20% of your energy.',
  },
  {
    prompt: 'An adult skeleton is made of 206 of these. What are they?',
    answer: 'BONES',
    fact: 'Babies are born with around 300 bones; many fuse together as they grow.',
  },
  {
    prompt: 'What do you do with your mouth wide open when you are tired or bored?',
    answer: 'YAWN',
    fact: 'Yawning is catching: even reading about it can make you yawn.',
  },
  {
    prompt: 'Which organ mixes your food with strong acid to start digesting it?',
    answer: 'STOMACH',
    fact: 'Its lining coats itself in mucus so that its own acid does not digest it.',
  },
  {
    prompt: 'How many senses do humans commonly have?',
    answer: 'FIVE',
    fact: 'Sight, hearing, smell, taste and touch, though scientists also count others, such as balance.',
  },
  {
    prompt: 'Which bony case protects your brain?',
    answer: 'SKULL',
    fact: 'It is made of 22 bones, and only one of them moves freely: your lower jaw.',
  },
  {
    prompt: 'Which two bean-shaped organs filter waste from the blood and make urine?',
    answer: 'KIDNEYS',
    fact: 'Together they filter about 180 litres of fluid a day, yet you pass only 1 to 2 litres.',
  },
  {
    prompt: 'What do you bite and chew with? Most adults have 32.',
    answer: 'TEETH',
    fact: 'Children have 20 baby teeth, which start to fall out at around age six.',
  },
  {
    prompt: 'What sudden burst of air clears dust and germs out of your nose?',
    answer: 'SNEEZE',
    fact: 'Your eyes almost always close by reflex when you sneeze.',
  },
  {
    prompt: 'Which organ processes nutrients and removes harmful substances from the blood?',
    answer: 'LIVER',
    fact: 'It can regrow: a liver can return to full size after part of it is removed.',
  },
  {
    prompt: 'What is the black circle in the middle of your eye that lets in light?',
    answer: 'PUPIL',
    fact: 'Your pupils widen in the dark, and also when you see something that interests you.',
  },
  {
    prompt: 'What salty water does your skin release to cool you down?',
    answer: 'SWEAT',
    fact: 'You have 2 to 4 million sweat glands, packed most tightly on your palms and soles.',
  },
  {
    prompt: 'What red liquid carries oxygen and food to every part of the body?',
    answer: 'BLOOD',
    fact: 'An adult has about 5 litres of it, and it travels all round the body in about a minute.',
  },
  {
    prompt: 'Which joint lets your arm bend in the middle?',
    answer: 'ELBOW',
    fact: 'The "funny bone" is not a bone: it is a nerve passing close to the skin at your elbow.',
  },
  {
    prompt: 'What does your body need each night to rest, while your brain stores memories?',
    answer: 'SLEEP',
    fact: 'Adults need about 7 to 9 hours of it a night, and teenagers need even more.',
  },
  {
    prompt: 'Which column of small bones runs down the middle of your back?',
    answer: 'SPINE',
    fact: 'You are about 1 cm taller in the morning: the discs in your spine settle during the day.',
  },
  {
    prompt: 'Which muscle in your mouth helps you taste, chew and speak?',
    answer: 'TONGUE',
    fact: 'Your taste buds are replaced about every two weeks.',
  },
  {
    prompt: 'Which gas do your lungs take from the air for your blood to carry?',
    answer: 'OXYGEN',
    fact: 'Air is only about 21% oxygen; most of the rest is nitrogen.',
  },
  {
    prompt: 'When you are cold or scared, tiny muscles raise your hairs and make these.',
    answer: 'GOOSEBUMPS',
    fact: 'A leftover from furry ancestors, whose raised fur kept them warm or made them look bigger.',
  },
  {
    prompt: 'What pulls on your bones to make your body move?',
    answer: 'MUSCLES',
    fact: 'You have more than 600 of them, making up about a third of your body weight.',
  },
  {
    prompt: 'What is the smallest bone in the body, found in the middle ear?',
    answer: 'STAPES',
    fact: 'It is about 3 mm long and shaped like a stirrup, which is what its Latin name means.',
  },
  {
    prompt: 'Which part of your face warms the air you breathe and helps you smell?',
    answer: 'NOSE',
    fact: 'Much of what we call flavour is really smell, which is why food tastes dull with a cold.',
  },
  {
    prompt: 'What is the longest bone in the body, found in your thigh?',
    answer: 'FEMUR',
    fact: 'It is roughly a quarter of your height.',
  },
  {
    prompt: 'Which salty liquid keeps your eyes clean and wet?',
    answer: 'TEARS',
    fact: 'You make them all the time, not only when you cry: each blink spreads a thin film over your eyes.',
  },
  {
    prompt: 'Which organ behind the stomach makes insulin?',
    answer: 'PANCREAS',
    fact: 'Insulin was first given to a patient in 1922: a 14-year-old boy in Toronto.',
  },
  {
    prompt: 'Which digit on your hand can touch all of the others?',
    answer: 'THUMB',
    fact: 'It has two bones, while each of your other fingers has three.',
  },
  {
    prompt: 'Which blood vessels carry blood back to your heart?',
    answer: 'VEINS',
    fact: 'They have tiny valves inside that stop your blood flowing backwards.',
  },
  {
    prompt: 'What grows from your scalp about 1 cm a month?',
    answer: 'HAIR',
    fact: 'Losing 50 to 100 hairs from your head every day is perfectly normal.',
  },
  {
    prompt: 'Which curved bones form a cage around your heart and lungs?',
    answer: 'RIBS',
    fact: 'Most people have 12 pairs of them, men and women alike.',
  },
  {
    prompt: 'What can you feel at your wrist each time your heart beats?',
    answer: 'PULSE',
    fact: "A resting adult's pulse is usually between 60 and 100 beats a minute.",
  },
  {
    prompt: 'What tough cords connect muscles to bones?',
    answer: 'TENDONS',
    fact: 'The Achilles tendon, at the back of your heel, is the strongest in the body.',
  },
  {
    prompt: 'What is the coloured ring of your eye called?',
    answer: 'IRIS',
    fact: 'No two are alike: even identical twins have different iris patterns.',
  },
  {
    prompt: 'Which liquid in your mouth starts breaking down food as you chew?',
    answer: 'SALIVA',
    fact: 'You make around a litre of it every day.',
  },
  {
    prompt: 'Which small bone protects the front of your knee joint?',
    answer: 'KNEECAP',
    fact: 'Babies are born with kneecaps of soft cartilage, which turn to bone in early childhood.',
  },
  {
    prompt: 'A healthy body is about 37 degrees on which temperature scale?',
    answer: 'CELSIUS',
    fact: 'That is 98.6 °F, and your temperature is usually lowest in the early morning.',
  },
  {
    prompt: 'The brain controls the body by sending messages along these.',
    answer: 'NERVES',
    fact: 'The fastest nerve signals travel at over 100 metres a second: more than 360 km an hour.',
  },
  {
    prompt: 'What hard plates protect the tips of your fingers and toes?',
    answer: 'NAILS',
    fact: 'Fingernails grow about 3 mm a month, two to three times faster than toenails.',
  },
  {
    prompt: 'What is the hard white outer layer of a tooth called?',
    answer: 'ENAMEL',
    fact: 'It is the hardest substance in the human body, harder even than bone.',
  },
  {
    prompt: 'Which dome-shaped muscle under your lungs helps you breathe?',
    answer: 'DIAPHRAGM',
    fact: 'A hiccup is a sudden twitch of it; the "hic" is your vocal cords snapping shut.',
  },
  {
    prompt: 'Which muscle bulges at the front of your upper arm when you bend it?',
    answer: 'BICEPS',
    fact: 'Its name is Latin for "two-headed": the muscle splits into two parts at the top.',
  },
  {
    prompt: 'What soft tissue inside your bones makes new blood cells?',
    answer: 'MARROW',
    fact: 'It makes hundreds of billions of new blood cells every day.',
  },
  {
    prompt: 'Which thin skin inside your ear shakes when sound reaches it?',
    answer: 'EARDRUM',
    fact: 'Its shaking passes through the three smallest bones in your body to your inner ear.',
  },
  {
    prompt: 'Every part of your body is built from these tiny living units. What are they?',
    answer: 'CELLS',
    fact: 'An adult body is made of around 30 trillion of them.',
  },
  {
    prompt: 'Which blood vessels carry blood away from your heart?',
    answer: 'ARTERIES',
    fact: 'Laid end to end, your blood vessels would stretch about 100,000 km, more than twice round the Earth.',
  },
  {
    prompt: 'Which joint joins your hand to your arm?',
    answer: 'WRIST',
    fact: 'It is made of eight small bones, called carpals.',
  },
  {
    prompt: 'Which stretchy organ stores urine until you go to the toilet?',
    answer: 'BLADDER',
    fact: "An adult's can comfortably hold about 400 to 600 millilitres.",
  },
  {
    prompt: 'What instructions, passed down from your parents, help decide your eye colour?',
    answer: 'GENES',
    fact: 'Any two people share about 99.9% of their DNA.',
  },
  {
    prompt: 'What tough bands connect one bone to another at a joint?',
    answer: 'LIGAMENTS',
    fact: 'A sprained ankle means these bands have been stretched or torn.',
  },
  {
    prompt: 'Which layer at the back of the eye turns light into signals for the brain?',
    answer: 'RETINA',
    fact: 'The image on it is upside down; your brain turns it the right way up.',
  },
  {
    prompt: 'Which mineral, found in milk, helps build strong bones and teeth?',
    answer: 'CALCIUM',
    fact: 'About 99% of the calcium in your body is stored in your bones and teeth.',
  },
  {
    prompt: 'Which tiny blood cells clump together to stop a cut from bleeding?',
    answer: 'PLATELETS',
    fact: 'Within seconds of a cut, they start sticking together to plug it.',
  },
  {
    prompt: 'Which organ on the left of your belly removes worn-out red blood cells?',
    answer: 'SPLEEN',
    fact: 'You can live without it: other organs take over most of its work.',
  },
  {
    prompt: 'Which hormone helps sugar move from your blood into your cells?',
    answer: 'INSULIN',
    fact: 'Its discovery in 1921 won a Nobel Prize just two years later.',
  },
  {
    prompt: 'After the stomach, food passes into this long, coiled tube. What is it?',
    answer: 'INTESTINE',
    fact: 'Millions of tiny finger-like villi line it and soak up the goodness from your food.',
  },
  {
    prompt: 'What is the pale yellow liquid part of blood called?',
    answer: 'PLASMA',
    fact: 'It makes up more than half of your blood, and it is about 90% water.',
  },
  {
    prompt: 'Which small pouch on the large intestine sometimes has to be removed?',
    answer: 'APPENDIX',
    fact: 'Long thought useless, it may in fact store helpful gut bacteria.',
  },
  {
    prompt: 'What are the nerve cells that carry messages in your brain called?',
    answer: 'NEURONS',
    fact: 'Your brain has about 86 billion of them.',
  },
];

/** Word II, "The Novel": Mary Shelley's Frankenstein (1818), its making, and its film myths. */
const NOVEL: NightWord[] = [
  {
    prompt: 'What is the first name of the scientist who builds the creature?',
    answer: 'VICTOR',
    fact: 'Victor Frankenstein is the creator; the creature itself is never given a name.',
  },
  {
    prompt: 'In which city does Victor grow up?',
    answer: 'GENEVA',
    fact: 'Victor begins his story: "I am by birth a Genevese."',
  },
  {
    prompt: 'In which German university town does Victor build the creature?',
    answer: 'INGOLSTADT',
    fact: 'Ingolstadt, in Bavaria, really had a university in the 1700s.',
  },
  {
    prompt: 'What is the surname of the Arctic explorer whose letters frame the novel?',
    answer: 'WALTON',
    fact: 'Robert Walton writes to his sister in England as his ship is trapped in the ice.',
  },
  {
    prompt: "In which frozen region does Walton's ship find Victor?",
    answer: 'ARCTIC',
    fact: 'Victor is found on a sheet of ice with a sledge, half frozen, chasing the creature north.',
  },
  {
    prompt: 'What is the name of the girl raised with Victor, who becomes his bride?',
    answer: 'ELIZABETH',
    fact: 'In the 1818 edition she is his cousin; in 1831 Mary Shelley made her an adopted orphan.',
  },
  {
    prompt: "What is the surname of Victor's best friend, Henry?",
    answer: 'CLERVAL',
    fact: 'Henry Clerval loves poetry and languages, the opposite of Victor’s obsession.',
  },
  {
    prompt: 'Which servant of the Frankensteins is wrongly hanged for a murder?',
    answer: 'JUSTINE',
    fact: 'Justine Moritz is condemned because the creature hid the evidence in her dress.',
  },
  {
    prompt: "What is the name of Victor's little brother, the creature's first victim?",
    answer: 'WILLIAM',
    fact: 'The creature takes a small portrait of their mother from the boy.',
  },
  {
    prompt: 'What is the surname of the author of Frankenstein?',
    answer: 'SHELLEY',
    fact: "Mary Shelley's mother was the writer Mary Wollstonecraft.",
  },
  {
    prompt: "The novel's subtitle is \"The Modern …\" whom?",
    answer: 'PROMETHEUS',
    fact: 'In Greek myth, Prometheus stole fire from the gods for humankind, and was punished for it.',
  },
  {
    prompt: 'Which poet hosted the Shelleys at Villa Diodati in the summer of 1816?',
    answer: 'BYRON',
    fact: "Lord Byron was the father of Ada Lovelace, often called the first computer programmer.",
  },
  {
    prompt: 'In which villa by Lake Geneva were ghost stories told in 1816? Villa …',
    answer: 'DIODATI',
    fact: 'Days of rain kept the guests indoors, reading ghost stories by the fire.',
  },
  {
    prompt: 'Which doctor at the villa wrote "The Vampyre" from the same ghost-story challenge?',
    answer: 'POLIDORI',
    fact: "John Polidori was Lord Byron's personal physician.",
  },
  {
    prompt: 'Mary Shelley dedicated Frankenstein to her father, William …?',
    answer: 'GODWIN',
    fact: 'William Godwin was a famous political philosopher and novelist.',
  },
  {
    prompt: 'The creature learns about creation from Paradise Lost. Who wrote it?',
    answer: 'MILTON',
    fact: "The novel's title page opens with lines from Paradise Lost: \"Did I request thee, Maker, from my clay to mould me man?\"",
  },
  {
    prompt: 'Which ancient writer\'s "Lives" does the creature read in the woods?',
    answer: 'PLUTARCH',
    fact: "He finds three books in a satchel: Paradise Lost, Plutarch's Lives and The Sorrows of Werter.",
  },
  {
    prompt: 'Who is the young man in the cottage the creature secretly watches, son of old De Lacey?',
    answer: 'FELIX',
    fact: 'The creature calls the family his "protectors" and gathers firewood for them at night.',
  },
  {
    prompt: 'Which young woman learns French in the cottage while the hidden creature learns too?',
    answer: 'SAFIE',
    fact: 'Felix teaches Safie, and the creature listens through the wall and learns with her.',
  },
  {
    prompt: "What is the name of Felix's sister in the De Lacey cottage?",
    answer: 'AGATHA',
    fact: 'The De Laceys are a French family living in exile and poverty.',
  },
  {
    prompt: 'Old De Lacey listens kindly to the creature because he cannot see. He is …?',
    answer: 'BLIND',
    fact: 'The creature hopes a man who cannot see his face will judge him by his words.',
  },
  {
    prompt: 'What does the creature find in the woods that both warms him and burns him?',
    answer: 'FIRE',
    fact: 'Wandering beggars left it behind, and he learns it gives both comfort and pain.',
  },
  {
    prompt: 'On which Scottish islands does Victor begin a second, female creature?',
    answer: 'ORKNEY',
    fact: 'Victor tears the half-finished companion apart, and the creature swears revenge.',
  },
  {
    prompt: "After Clerval's murder, on which island is Victor arrested?",
    answer: 'IRELAND',
    fact: 'His boat drifts to the Irish coast, where he is accused of the murder.',
  },
  {
    prompt: 'What is the name of the kind magistrate who looks after Victor in Ireland?',
    answer: 'KIRWIN',
    fact: "Mr. Kirwin sends for Victor's father, who takes him home.",
  },
  {
    prompt: 'Young Victor is fascinated by which old alchemist, Cornelius …?',
    answer: 'AGRIPPA',
    fact: 'His father calls the book "sad trash", which only makes Victor more curious.',
  },
  {
    prompt: 'Besides Agrippa, which Renaissance alchemist does young Victor devour?',
    answer: 'PARACELSUS',
    fact: 'Victor read Cornelius Agrippa, Paracelsus and Albertus Magnus.',
  },
  {
    prompt: 'Which kind professor at Ingolstadt inspires Victor to study chemistry?',
    answer: 'WALDMAN',
    fact: 'M. Waldman praises scientists who "penetrate into the recesses of nature".',
  },
  {
    prompt: 'In which month does the creature open its eyes? "It was on a dreary night of …"',
    answer: 'NOVEMBER',
    fact: 'Rain patters on the windowpanes as the candle burns out.',
  },
  {
    prompt: 'What colour is the dull eye that opens on that night?',
    answer: 'YELLOW',
    fact: 'Victor sees "the dull yellow eye of the creature open".',
  },
  {
    prompt: 'About how many feet tall does Victor make the creature?',
    answer: 'EIGHT',
    fact: 'He made it gigantic because small body parts slowed his work.',
  },
  {
    prompt: 'Myth buster: in the novel, what is the creature never given?',
    answer: 'NAME',
    fact: 'People call the creature "Frankenstein", but that is its maker’s surname.',
  },
  {
    prompt: 'Myth buster: which hunchbacked assistant never appears in the novel?',
    answer: 'IGOR',
    fact: 'Victor works alone; the assistant comes from later plays and films.',
  },
  {
    prompt: 'Myth buster: what famous neck hardware is not in the novel?',
    answer: 'BOLTS',
    fact: "They come from Jack Pierce's make-up for the 1931 film.",
  },
  {
    prompt: 'Which actor played the creature in the 1931 film?',
    answer: 'KARLOFF',
    fact: 'Boris Karloff was born William Henry Pratt.',
  },
  {
    prompt: 'The novel opens not with a chapter but with what, written by Walton?',
    answer: 'LETTERS',
    fact: 'The whole story is told inside letters: an epistolary novel.',
  },
  {
    prompt: "What is the first name of Walton's sister, Mrs. Saville?",
    answer: 'MARGARET',
    fact: 'Each of Walton\'s letters is addressed "To Mrs. Saville, England".',
  },
  {
    prompt: 'From which Russian port does Walton write his second letter?',
    answer: 'ARCHANGEL',
    fact: 'There he hires a ship for his voyage towards the North Pole.',
  },
  {
    prompt: "What do Walton's sailors see far off on the ice, pulled by dogs, carrying a giant?",
    answer: 'SLEDGE',
    fact: 'The next morning they rescue Victor from another one, nearly frozen.',
  },
  {
    prompt: 'The creature vows to end his life at the Pole: "I shall ascend my funeral …"',
    answer: 'PILE',
    fact: 'Then he leaps onto an ice raft and is "lost in darkness and distance".',
  },
  {
    prompt: "What is the first name of Victor's mother?",
    answer: 'CAROLINE',
    fact: 'She dies just before Victor leaves for university.',
  },
  {
    prompt: "What is the name of Victor's brother who survives the story?",
    answer: 'ERNEST',
    fact: 'Victor has two younger brothers, Ernest and William.',
  },
  {
    prompt: "Which fever kills Victor's mother? … fever",
    answer: 'SCARLET',
    fact: 'She caught it while nursing Elizabeth back to health.',
  },
  {
    prompt: 'On which mountain near Chamounix does the creature meet Victor and tell his story?',
    answer: 'MONTANVERT',
    fact: 'The creature crosses the Mer de Glace, the "sea of ice", to reach him.',
  },
  {
    prompt: 'Which science does M. Waldman persuade Victor to study?',
    answer: 'CHEMISTRY',
    fact: 'Waldman calls it the branch of natural philosophy where the greatest improvements have been made.',
  },
  {
    prompt: 'What does the creature demand that Victor make for him?',
    answer: 'COMPANION',
    fact: 'He asks for a female "as deformed and horrible as myself".',
  },
  {
    prompt: 'How was Frankenstein first published in 1818?',
    answer: 'ANONYMOUS',
    fact: 'Many readers assumed Percy Shelley had written it.',
  },
  {
    prompt: "What was the first name of Mary's husband, who wrote the 1818 preface?",
    answer: 'PERCY',
    fact: 'Percy Bysshe Shelley was one of the great Romantic poets.',
  },
  {
    prompt: 'How old was Mary Shelley when she began Frankenstein?',
    answer: 'EIGHTEEN',
    fact: 'She began it in June 1816 and it was published in January 1818.',
  },
  {
    prompt: 'What kind of story did Byron challenge his guests to write? A … story',
    answer: 'GHOST',
    fact: '"We will each write a ghost story," said Lord Byron.',
  },
  {
    prompt: 'The idea came to Mary Shelley at night, in a waking …?',
    answer: 'DREAM',
    fact: 'She saw "the pale student of unhallowed arts kneeling beside the thing he had put together".',
  },
  {
    prompt: 'What does the creature call the shed where he hides beside the cottage?',
    answer: 'HOVEL',
    fact: 'Through a small chink in the wall he watches the family every day.',
  },
  {
    prompt: 'The creature warns Victor: "I shall be with you on your wedding-…"',
    answer: 'NIGHT',
    fact: 'Victor thinks the threat is against himself, but the creature kills Elizabeth.',
  },
  {
    prompt: 'Towards which pole is Walton sailing?',
    answer: 'NORTH',
    fact: 'He hopes to find the secret of "the wondrous power which attracts the needle".',
  },
  {
    prompt: 'Which language does the creature learn by listening to the De Laceys?',
    answer: 'FRENCH',
    fact: 'The family were exiled from Paris.',
  },
  {
    prompt: "What does the creature find in the pocket of Victor's coat, telling how he was made?",
    answer: 'JOURNAL',
    fact: 'Victor\'s notes describe "the four months that preceded my creation".',
  },
  {
    prompt: "What is the first name of Victor's father?",
    answer: 'ALPHONSE',
    fact: "He dies of grief after Elizabeth's murder.",
  },
  {
    prompt: 'Where does Victor die at the end of the novel? On Walton\'s …',
    answer: 'SHIP',
    fact: "The creature comes aboard and mourns over his maker's body.",
  },
  {
    prompt: 'Which old art of turning metals to gold did young Victor love?',
    answer: 'ALCHEMY',
    fact: 'He dreamed of the elixir of life and of raising ghosts.',
  },
  {
    prompt: 'Mary Shelley\'s 1831 introduction mentions which science of "animal electricity"?',
    answer: 'GALVANISM',
    fact: '"Perhaps a corpse would be re-animated; galvanism had given token of such things."',
  },
];

export type NightPair = readonly [NightWord, NightWord];

/** Night N's two words, in order: the Body, then the Novel. */
export const NIGHT_PAIRS: NightPair[] = BODY.map((body, i) => {
  const novel = NOVEL[i];
  if (!novel) throw new Error(`Night ${i + 1} has no novel word`);
  return [body, novel];
});

export function pairForNight(night: number): NightPair {
  const count = NIGHT_PAIRS.length;
  const index = (((night - 1) % count) + count) % count;
  const pair = NIGHT_PAIRS[index];
  if (!pair) throw new Error(`No words for night ${night}`);
  return pair;
}
