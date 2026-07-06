export interface Phrase {
  text: string;
  language: 'mn' | 'en';
  difficulty: 'easy' | 'medium' | 'hard';
}

export const PHRASES: Phrase[] = [
  // Mongolian phrases
  {
    text: "Хурдан бөгөөд зөв бичих нь компьютер ашиглах ур чадварыг ихээхэн сайжруулдаг.",
    language: "mn",
    difficulty: "easy"
  },
  {
    text: "Монгол Улсын нийслэл Улаанбаатар хот нь дэлхийн хамгийн хүйтэн нийслэлд тооцогддог.",
    language: "mn",
    difficulty: "medium"
  },
  {
    text: "Сурах шиг сайхан зүйл үгүй бөгөөд өдөр бүр шинэ мэдлэг олж авах нь урам зориг өгдөг.",
    language: "mn",
    difficulty: "easy"
  },
  {
    text: "Тэвчээр бол амжилтын түлхүүр мөн бөгөөд тууштай хүн л хүссэн зорилгодоо хүрч чадна.",
    language: "mn",
    difficulty: "medium"
  },
  {
    text: "Хэрэв чи амжилтанд хүрэхийг хүсвэл өнөөдрөөс эхлэн өөрийгөө сорьж, цагаа зөв хуваарилж сур.",
    language: "mn",
    difficulty: "hard"
  },
  {
    text: "Хуучин хүү хэмээх зохиолыг Доржийн Нацагдорж бичсэн бөгөөд монголын шинэ үеийн уран зохиолын эхлэл юм.",
    language: "mn",
    difficulty: "hard"
  },
  {
    text: "Эв нэгдэлтэй байвал ямар ч хэцүү бэрхшээлийг хамтдаа даван туулж чадна гэдгийг санаж яваарай.",
    language: "mn",
    difficulty: "medium"
  },
  {
    text: "Ухаантай хүн үргэлж бусдаас суралцдаг бол тэнэг хүн өөрийгөө бүхнийг мэднэ гэж боддог байна.",
    language: "mn",
    difficulty: "hard"
  },
  {
    text: "Морин хуур бол монгол түмний түүх соёл, сэтгэлийн аялгууг илэрхийлэгч үндэсний гайхамшигт хөгжим мөн.",
    language: "mn",
    difficulty: "medium"
  },

  // English phrases
  {
    text: "The quick brown fox jumps over the lazy dog.",
    language: "en",
    difficulty: "easy"
  },
  {
    text: "Practice makes perfect, and typing every day will dramatically improve your speed.",
    language: "en",
    difficulty: "medium"
  },
  {
    text: "Artificial intelligence is changing the way we write code and build applications.",
    language: "en",
    difficulty: "medium"
  },
  {
    text: "React and Firebase make it incredibly easy to build real-time collaborative web applications.",
    language: "en",
    difficulty: "hard"
  },
  {
    text: "To be or not to be, that is the question of human existence and choices.",
    language: "en",
    difficulty: "easy"
  }
];

export type VehicleType = 'car' | 'rocket' | 'horse';

export interface Vehicle {
  id: VehicleType;
  emoji: string;
  name_mn: string;
  name_en: string;
  color: string;
  bgLight: string;
}

export const VEHICLES: Vehicle[] = [
  {
    id: 'horse',
    emoji: "🐎",
    name_mn: "Морь",
    name_en: "Horse",
    color: "text-amber-600 bg-amber-50 border-amber-200",
    bgLight: "bg-amber-100"
  },
  {
    id: 'car',
    emoji: "🏎️",
    name_mn: "Уралдааны машин",
    name_en: "Race Car",
    color: "text-red-600 bg-red-50 border-red-200",
    bgLight: "bg-red-100"
  },
  {
    id: 'rocket',
    emoji: "🚀",
    name_mn: "Пуужин",
    name_en: "Rocket",
    color: "text-blue-600 bg-blue-50 border-blue-200",
    bgLight: "bg-blue-100"
  }
];
