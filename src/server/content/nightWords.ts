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

/** Word I, "The Laboratory": general knowledge with a laboratory flavour. */
const LABORATORY: NightWord[] = [
  {
    prompt: 'Which organ pumps blood through the body?',
    answer: 'HEART',
    fact: 'An adult heart beats around 100,000 times a day.',
  },
  {
    prompt: 'Which organ holds about 86 billion nerve cells?',
    answer: 'BRAIN',
    fact: 'The brain is about 2% of your weight but uses about 20% of your energy.',
  },
  {
    prompt: 'What giant electric spark leaps between storm clouds and the ground?',
    answer: 'LIGHTNING',
    fact: 'A bolt heats the air around it to about 30,000 °C, several times hotter than the surface of the Sun.',
  },
  {
    prompt: 'What do you hear when lightning makes the air expand suddenly?',
    answer: 'THUNDER',
    fact: 'Count the seconds from flash to rumble and divide by three: that is roughly the distance in kilometres.',
  },
  {
    prompt: 'Which Italian scientist built the first electric battery in 1800?',
    answer: 'VOLTA',
    fact: 'The volt is named after Alessandro Volta and his "voltaic pile".',
  },
  {
    prompt: "Which Italian scientist made dead frogs' legs twitch with electricity in the 1780s?",
    answer: 'GALVANI',
    fact: 'Luigi Galvani believed living things made their own "animal electricity".',
  },
  {
    prompt: 'What frame of 206 bones holds up an adult human body?',
    answer: 'SKELETON',
    fact: 'Babies are born with around 300 bones; many fuse together as they grow.',
  },
  {
    prompt: 'What is the longest bone in the human body?',
    answer: 'FEMUR',
    fact: "The thigh bone is roughly a quarter of a person's height.",
  },
  {
    prompt: 'What is the smallest bone in the body, deep inside the ear?',
    answer: 'STAPES',
    fact: 'It is about 3 mm long and shaped like a stirrup.',
  },
  {
    prompt: 'What is the largest organ of the human body?',
    answer: 'SKIN',
    fact: "Your skin's outer layer replaces itself about once a month.",
  },
  {
    prompt: 'What is the hardest substance in the human body?',
    answer: 'ENAMEL',
    fact: 'Tooth enamel is harder than bone, but it cannot grow back once it is lost.',
  },
  {
    prompt: 'Which gas do your lungs take from the air to keep you alive?',
    answer: 'OXYGEN',
    fact: 'About 21% of the air we breathe is oxygen.',
  },
  {
    prompt: 'Which gas makes up about 78% of the air?',
    answer: 'NITROGEN',
    fact: 'Liquid nitrogen boils at −196 °C.',
  },
  {
    prompt: 'What is the lightest and most common element in the universe?',
    answer: 'HYDROGEN',
    fact: 'Hydrogen is about three quarters of all the ordinary matter in the universe.',
  },
  {
    prompt: 'Which metal is liquid at room temperature?',
    answer: 'MERCURY',
    fact: 'Old thermometers used mercury because it expands evenly as it warms.',
  },
  {
    prompt: 'Which reddish metal is used in most electric wires?',
    answer: 'COPPER',
    fact: 'Only silver conducts electricity better than copper.',
  },
  {
    prompt: 'The word "electricity" comes from the Greek name of which golden fossil resin?',
    answer: 'AMBER',
    fact: 'Rubbed amber picks up dust and feathers; the Greeks called it "elektron".',
  },
  {
    prompt: 'What attracts iron and always has a north and a south pole?',
    answer: 'MAGNET',
    fact: 'Cut a magnet in half and you get two magnets, each with both poles.',
  },
  {
    prompt: 'Which tool uses a magnetised needle to point north?',
    answer: 'COMPASS',
    fact: "The needle lines up with the Earth's own magnetic field.",
  },
  {
    prompt: 'Which English scientist discovered how to make electricity with a moving magnet in 1831?',
    answer: 'FARADAY',
    fact: "Michael Faraday's discovery is the principle behind every electric generator.",
  },
  {
    prompt: 'Which scientist described gravity and three laws of motion in 1687?',
    answer: 'NEWTON',
    fact: 'The unit of force, the newton, is named after Isaac Newton.',
  },
  {
    prompt: 'Which naturalist sailed on HMS Beagle and wrote On the Origin of Species?',
    answer: 'DARWIN',
    fact: 'On the Origin of Species was published in 1859.',
  },
  {
    prompt: 'Which English doctor made the first vaccine, against smallpox, in 1796?',
    answer: 'JENNER',
    fact: 'Edward Jenner used cowpox; "vaccine" comes from "vacca", Latin for cow.',
  },
  {
    prompt: 'What is a nerve cell that carries electrical signals called?',
    answer: 'NEURON',
    fact: 'Some nerve signals travel at more than 100 metres per second.',
  },
  {
    prompt: 'What do doctors feel at your wrist to count your heartbeats?',
    answer: 'PULSE',
    fact: 'A resting adult pulse is usually between 60 and 100 beats a minute.',
  },
  {
    prompt: 'Which pair of organs fill with air when you breathe in?',
    answer: 'LUNGS',
    fact: 'The left lung is a little smaller than the right, to make room for the heart.',
  },
  {
    prompt: 'Which organ can grow back after part of it is removed?',
    answer: 'LIVER',
    fact: 'The liver can regrow to full size from as little as about a quarter of it.',
  },
  {
    prompt: 'Which bean-shaped organ filters your blood?',
    answer: 'KIDNEY',
    fact: 'People can live a healthy life with only one of their two kidneys.',
  },
  {
    prompt: 'What is the yellowish liquid part of blood called?',
    answer: 'PLASMA',
    fact: "Plasma is a little over half of your blood's volume.",
  },
  {
    prompt: 'Which layer at the back of the eye turns light into nerve signals?',
    answer: 'RETINA',
    fact: 'The image on the retina is upside down; the brain turns it the right way up.',
  },
  {
    prompt: 'Which sea creature has three hearts and blue blood?',
    answer: 'OCTOPUS',
    fact: 'Two of its hearts pump blood through the gills, the third to the rest of the body.',
  },
  {
    prompt: 'Which large black bird is said to guard the Tower of London?',
    answer: 'RAVEN',
    fact: 'Legend says the kingdom will fall if the ravens ever leave the Tower.',
  },
  {
    prompt: 'Which eight-legged creature spins silk?',
    answer: 'SPIDER',
    fact: 'Weight for weight, some spider silk is stronger than steel.',
  },
  {
    prompt: 'What is it called when the Moon hides the Sun?',
    answer: 'ECLIPSE',
    fact: 'A total solar eclipse lasts at most about seven and a half minutes in one place.',
  },
  {
    prompt: 'What is the largest planet in our solar system?',
    answer: 'JUPITER',
    fact: 'More than 1,300 Earths could fit inside Jupiter.',
  },
  {
    prompt: 'Which planet is the hottest in our solar system?',
    answer: 'VENUS',
    fact: 'Its thick clouds trap heat, so it is hotter than Mercury, though farther from the Sun.',
  },
  {
    prompt: 'Which planet is famous for its bright rings of ice and rock?',
    answer: 'SATURN',
    fact: 'Saturn is so light for its size that it would float in a big enough bath.',
  },
  {
    prompt: 'What arc of colours appears when sunlight shines through raindrops?',
    answer: 'RAINBOW',
    fact: 'Each raindrop splits white light into colours, like a tiny prism.',
  },
  {
    prompt: 'What stick of wax and wick lit laboratories before gas and electric light?',
    answer: 'CANDLE',
    fact: 'Tallow candles, made from animal fat, were cheaper than beeswax but smoky and smelly.',
  },
  {
    prompt: 'What small, very sharp knife does a surgeon use?',
    answer: 'SCALPEL',
    fact: 'Modern scalpels usually have blades that are thrown away after one use.',
  },
  {
    prompt: 'What is one loop of thread through a wound called?',
    answer: 'STITCH',
    fact: 'Some stitches are made of thread the body slowly absorbs, so they never need removing.',
  },
  {
    prompt: "What is the study of the body's structure called?",
    answer: 'ANATOMY',
    fact: "Andreas Vesalius's illustrated anatomy book of 1543 changed how doctors learned the body.",
  },
  {
    prompt: 'What bony case protects the brain?',
    answer: 'SKULL',
    fact: 'The adult skull has 22 bones, most joined by fixed seams called sutures.',
  },
  {
    prompt: 'What tough cord joins a muscle to a bone?',
    answer: 'TENDON',
    fact: 'The Achilles tendon, at the back of the heel, is the strongest in the body.',
  },
  {
    prompt: 'What is the clear window at the front of the eye called?',
    answer: 'CORNEA',
    fact: 'The cornea has no blood vessels; it takes its oxygen straight from the air.',
  },
  {
    prompt: 'What slow river of ice creeps down a mountain valley?',
    answer: 'GLACIER',
    fact: 'The Mer de Glace on Mont Blanc is the longest glacier in France.',
  },
  {
    prompt: 'What instrument did Galileo turn to the night sky in 1609?',
    answer: 'TELESCOPE',
    fact: 'With it he discovered four moons circling Jupiter.',
  },
  {
    prompt: 'What instrument first showed scientists cells and tiny living things?',
    answer: 'MICROSCOPE',
    fact: 'In the 1670s Antonie van Leeuwenhoek saw what he called "animalcules" through his lenses.',
  },
  {
    prompt: 'Which light gas makes balloons float and voices squeaky?',
    answer: 'HELIUM',
    fact: "Helium was found in the Sun's light in 1868, years before it was found on Earth.",
  },
  {
    prompt: 'Which metal in your blood carries oxygen inside red cells?',
    answer: 'IRON',
    fact: 'The iron in haemoglobin is what makes blood red.',
  },
  {
    prompt: 'Which metal conducts electricity better than any other?',
    answer: 'SILVER',
    fact: 'It is too costly for most wires, so copper is used instead.',
  },
  {
    prompt: 'What goes from new to full and back every 29.5 days?',
    answer: 'MOON',
    fact: 'We always see the same side of the Moon from Earth.',
  },
  {
    prompt: 'What icy wanderer grows a glowing tail as it nears the Sun?',
    answer: 'COMET',
    fact: "Halley's Comet returns about every 76 years; it is next due in 2061.",
  },
  {
    prompt: 'Which inventor gave his name to a coil that throws huge electric sparks?',
    answer: 'TESLA',
    fact: 'Nikola Tesla built his coil in 1891. There is one in this laboratory.',
  },
  {
    prompt: 'What is the smallest unit of a chemical element?',
    answer: 'ATOM',
    fact: 'Most of an atom is empty space around a tiny, heavy nucleus.',
  },
  {
    prompt: 'What are the remains of an ancient creature preserved in rock called?',
    answer: 'FOSSIL',
    fact: "Mary Anning found famous fossil sea reptiles on England's coast in the early 1800s.",
  },
  {
    prompt: 'What mountain can erupt with lava and ash?',
    answer: 'VOLCANO',
    fact: 'The 1815 eruption of Mount Tambora brought 1816, the "Year Without a Summer", when Frankenstein was imagined.',
  },
  {
    prompt: 'Which instrument measures air pressure to warn of storms?',
    answer: 'BAROMETER',
    fact: 'A falling barometer often means bad weather is on its way.',
  },
  {
    prompt: 'What is the smallest living unit of your body?',
    answer: 'CELL',
    fact: 'Your body is made of tens of trillions of cells.',
  },
  {
    prompt: 'What red fluid carries oxygen around your body?',
    answer: 'BLOOD',
    fact: 'An adult has about five litres of blood.',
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

/** Night N's two words, in order: the Laboratory, then the Novel. */
export const NIGHT_PAIRS: NightPair[] = LABORATORY.map((lab, i) => {
  const novel = NOVEL[i];
  if (!novel) throw new Error(`Night ${i + 1} has no novel word`);
  return [lab, novel];
});

export function pairForNight(night: number): NightPair {
  const count = NIGHT_PAIRS.length;
  const index = (((night - 1) % count) + count) % count;
  const pair = NIGHT_PAIRS[index];
  if (!pair) throw new Error(`No words for night ${night}`);
  return pair;
}
