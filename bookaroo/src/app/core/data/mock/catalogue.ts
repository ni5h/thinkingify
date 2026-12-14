import { Book } from '../../models/book.model';

// 📖 Bookaroo's pretend book finder. When you add a book, this is where we
// look for it. Later, a real book database will take over.
export const CATALOGUE: Book[] = [
  { id: 'b1', title: 'Diary of a Wimpy Kid', author: 'Jeff Kinney', category: 'Funny', description: 'Greg writes down all the embarrassing, ridiculous things that happen in middle school.' },
  { id: 'b2', title: 'Diary of a Wimpy Kid: Rodrick Rules', author: 'Jeff Kinney', category: 'Funny', description: 'Greg has a secret from the summer, and his big brother knows exactly what it is.' },
  { id: 'b3', title: "Harry Potter and the Philosopher's Stone", author: 'J.K. Rowling', category: 'Fantasy', description: 'A boy finds out he is a wizard and goes off to a school full of magic.' },
  { id: 'b4', title: 'Harry Potter and the Chamber of Secrets', author: 'J.K. Rowling', category: 'Fantasy', description: 'Something dangerous is creeping around Hogwarts, and Harry hears it in the walls.' },
  { id: 'b5', title: 'Matilda', author: 'Roald Dahl', category: 'Funny', description: 'A very clever girl who loves books stands up to the scariest headmistress ever.' },
  { id: 'b6', title: 'Charlie and the Chocolate Factory', author: 'Roald Dahl', category: 'Funny', description: 'Five golden tickets open the doors of the strangest chocolate factory in the world.' },
  { id: 'b7', title: 'The BFG', author: 'Roald Dahl', category: 'Fantasy', description: 'Sophie is snatched from her bed by a giant who turns out to be very friendly.' },
  { id: 'b8', title: "Charlotte's Web", author: 'E.B. White', category: 'Animals', description: 'A clever spider weaves words into her web to save her friend, a little pig.' },
  { id: 'b9', title: 'The Jungle Book', author: 'Rudyard Kipling', category: 'Animals', description: 'Mowgli grows up in the jungle with wolves, a bear and a panther for a family.' },
  { id: 'b10', title: 'Treasure Island', author: 'Robert Louis Stevenson', category: 'Adventure', description: 'A map, a ship and a crew of pirates who cannot be trusted.' },
  { id: 'b11', title: 'Five on a Treasure Island', author: 'Enid Blyton', category: 'Adventure', description: 'Four children and a dog explore a ruined castle on a mysterious island.' },
  { id: 'b12', title: 'The Lightning Thief', author: 'Rick Riordan', category: 'Fantasy', description: 'Percy discovers the Greek gods are real, and one of them thinks he is a thief.' },
  { id: 'b13', title: 'The Lion, the Witch and the Wardrobe', author: 'C.S. Lewis', category: 'Fantasy', description: 'Four children step through a wardrobe into a land trapped in winter.' },
  { id: 'b14', title: 'The Secret of the Old Clock', author: 'Carolyn Keene', category: 'Mystery', description: 'Nancy Drew follows the clues to a missing will.' },
  { id: 'b15', title: 'The Tower Treasure', author: 'Franklin W. Dixon', category: 'Mystery', description: 'The Hardy Boys hunt for stolen treasure to clear an innocent man.' },
  { id: 'b16', title: 'The London Eye Mystery', author: 'Siobhan Dowd', category: 'Mystery', description: 'A boy gets on the London Eye and never gets off. Where did he go?' },
  { id: 'b17', title: 'Holes', author: 'Louis Sachar', category: 'Adventure', description: 'Stanley is sent to a camp where boys dig holes all day, but why?' },
  { id: 'b18', title: 'Dog Man', author: 'Dav Pilkey', category: 'Funny', description: 'Part dog, part man, all crime-fighting silliness.' },
  { id: 'b19', title: 'The Adventures of Captain Underpants', author: 'Dav Pilkey', category: 'Funny', description: 'Two pranksters accidentally turn their head teacher into a superhero.' },
  { id: 'b20', title: 'The Wild Robot', author: 'Peter Brown', category: 'Science', description: 'A robot wakes up alone on an island and has to learn from the animals.' },
  { id: 'b21', title: "George's Secret Key to the Universe", author: 'Lucy and Stephen Hawking', category: 'Science', description: 'A supercomputer opens a doorway to a trip around outer space.' },
  { id: 'b22', title: 'The Magic School Bus Inside the Human Body', author: 'Joanna Cole', category: 'Science', description: "Ms. Frizzle's class takes a field trip through someone's insides!" },
  { id: 'b23', title: 'Wonder', author: 'R.J. Palacio', category: 'Real Life', description: 'Auggie goes to a real school for the very first time and learns who his friends are.' },
  { id: 'b24', title: 'Swami and Friends', author: 'R.K. Narayan', category: 'Real Life', description: 'The funny everyday adventures of a schoolboy in the town of Malgudi.' },
];
