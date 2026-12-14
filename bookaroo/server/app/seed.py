"""🎭 Fills the database with Bookaroo's pretend students and books.

Run it with:  poetry run python -m app.seed
It wipes everything first, so you always start from the same place.
All these students are made up, so no real kid's information is ever stored.
"""

import asyncio
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import SCHEMA, Book, Exchange, Listing, Parent, School, Student, WishlistItem

SCHOOL = "Maple Tree School"

STUDENTS = [
    # id, name, class, section, animal, status
    ("s1", "Aarav", "4", "A", "🦊", "approved"),
    ("s2", "Meher", "4", "B", "🦉", "approved"),
    ("s3", "Tara", "5", "A", "🐬", "approved"),
    ("s4", "Rohan", "5", "C", "🐯", "approved"),
    ("s5", "Zoya", "6", "B", "🦋", "approved"),
    ("s6", "Zoravar", "4", "C", "🐢", "waiting"),  # the school hasn't said yes yet
]

BOOKS = [
    ("b1", "Diary of a Wimpy Kid", "Jeff Kinney", "Funny", "Greg writes down all the embarrassing, ridiculous things that happen in middle school."),
    ("b2", "Diary of a Wimpy Kid: Rodrick Rules", "Jeff Kinney", "Funny", "Greg has a secret from the summer, and his big brother knows exactly what it is."),
    ("b3", "Harry Potter and the Philosopher's Stone", "J.K. Rowling", "Fantasy", "A boy finds out he is a wizard and goes off to a school full of magic."),
    ("b4", "Harry Potter and the Chamber of Secrets", "J.K. Rowling", "Fantasy", "Something dangerous is creeping around Hogwarts, and Harry hears it in the walls."),
    ("b5", "Matilda", "Roald Dahl", "Funny", "A very clever girl who loves books stands up to the scariest headmistress ever."),
    ("b6", "Charlie and the Chocolate Factory", "Roald Dahl", "Funny", "Five golden tickets open the doors of the strangest chocolate factory in the world."),
    ("b7", "The BFG", "Roald Dahl", "Fantasy", "Sophie is snatched from her bed by a giant who turns out to be very friendly."),
    ("b8", "Charlotte's Web", "E.B. White", "Animals", "A clever spider weaves words into her web to save her friend, a little pig."),
    ("b9", "The Jungle Book", "Rudyard Kipling", "Animals", "Mowgli grows up in the jungle with wolves, a bear and a panther for a family."),
    ("b10", "Treasure Island", "Robert Louis Stevenson", "Adventure", "A map, a ship and a crew of pirates who cannot be trusted."),
    ("b11", "Five on a Treasure Island", "Enid Blyton", "Adventure", "Four children and a dog explore a ruined castle on a mysterious island."),
    ("b12", "The Lightning Thief", "Rick Riordan", "Fantasy", "Percy discovers the Greek gods are real, and one of them thinks he is a thief."),
    ("b13", "The Lion, the Witch and the Wardrobe", "C.S. Lewis", "Fantasy", "Four children step through a wardrobe into a land trapped in winter."),
    ("b14", "The Secret of the Old Clock", "Carolyn Keene", "Mystery", "Nancy Drew follows the clues to a missing will."),
    ("b15", "The Tower Treasure", "Franklin W. Dixon", "Mystery", "The Hardy Boys hunt for stolen treasure to clear an innocent man."),
    ("b16", "The London Eye Mystery", "Siobhan Dowd", "Mystery", "A boy gets on the London Eye and never gets off. Where did he go?"),
    ("b17", "Holes", "Louis Sachar", "Adventure", "Stanley is sent to a camp where boys dig holes all day, but why?"),
    ("b18", "Dog Man", "Dav Pilkey", "Funny", "Part dog, part man, all crime-fighting silliness."),
    ("b19", "The Adventures of Captain Underpants", "Dav Pilkey", "Funny", "Two pranksters accidentally turn their head teacher into a superhero."),
    ("b20", "The Wild Robot", "Peter Brown", "Science", "A robot wakes up alone on an island and has to learn from the animals."),
    ("b21", "George's Secret Key to the Universe", "Lucy and Stephen Hawking", "Science", "A supercomputer opens a doorway to a trip around outer space."),
    ("b22", "The Magic School Bus Inside the Human Body", "Joanna Cole", "Science", "Ms. Frizzle's class takes a field trip through someone's insides!"),
    ("b23", "Wonder", "R.J. Palacio", "Real Life", "Auggie goes to a real school for the very first time and learns who his friends are."),
    ("b24", "Swami and Friends", "R.K. Narayan", "Real Life", "The funny everyday adventures of a schoolboy in the town of Malgudi."),
]

# Which student offers which book, newest first. Listing ids are l1, l2, ...
SHELF = [
    ("b1", "s1"), ("b3", "s2"), ("b20", "s3"), ("b5", "s4"), ("b14", "s5"), ("b12", "s1"),
    ("b8", "s2"), ("b18", "s3"), ("b10", "s4"), ("b23", "s5"), ("b16", "s1"), ("b7", "s2"),
    ("b21", "s3"), ("b11", "s4"), ("b9", "s5"), ("b6", "s1"), ("b17", "s2"), ("b24", "s3"),
]

# Swaps already happening, so the "I Got My Book" button shows straight away.
# (book wanted, its owner, book offered, the student who asked)
STARTING_SWAPS = [
    ("b16", "s1", "b24", "s3"),  # Aarav and Tara
    ("b8", "s2", "b11", "s4"),   # Meher and Rohan
    ("b12", "s1", "b14", "s5"),  # Aarav and Zoya
]

# Books students are hoping for. These also decide "Popular Books in My School".
WISHES = [("s2", "b1"), ("s5", "b1"), ("s4", "b3"), ("s3", "b3"), ("s4", "b18"), ("s1", "b18"),
          ("s5", "b20"), ("s3", "b5"), ("s1", "b23")]


async def reset_and_seed(session: AsyncSession) -> None:
    # Only ever wipes Bookaroo's own schema.
    await session.execute(text(f"TRUNCATE {SCHEMA}.schools, {SCHEMA}.parents, {SCHEMA}.students, {SCHEMA}.books RESTART IDENTITY CASCADE"))

    session.add(School(name=SCHOOL, is_practice=True))
    await session.flush()
    session.add_all(
        Student(id=i, name=n, school=SCHOOL, class_name=c, section=s, avatar=a, status=st)
        for i, n, c, s, a, st in STUDENTS
    )
    session.add_all(Book(id=i, title=t, author=a, category=c, description=d) for i, t, a, c, d in BOOKS)
    await session.flush()

    now = datetime.now(UTC)
    listings = {}
    for n, (book_id, owner_id) in enumerate(SHELF, start=1):
        listing = Listing(id=f"l{n}", book_id=book_id, owner_id=owner_id, status="available",
                          created_at=now - timedelta(minutes=n))
        listings[(book_id, owner_id)] = listing
        session.add(listing)
    await session.flush()

    for n, (wanted, owner, offered, requester) in enumerate(STARTING_SWAPS, start=1):
        requested_listing = listings[(wanted, owner)]
        offered_listing = listings[(offered, requester)]
        requested_listing.status = "reserved"
        offered_listing.status = "reserved"
        session.add(Exchange(id=f"e{n}", requester_id=requester, owner_id=owner,
                             requested_listing_id=requested_listing.id, offered_listing_id=offered_listing.id,
                             status="handover_pending"))

    session.add_all(WishlistItem(student_id=s, book_id=b) for s, b in WISHES)
    await session.commit()


async def main() -> None:
    from app.db import SessionLocal, engine

    async with SessionLocal() as session:
        # Never wipe real families' books and swaps by accident.
        if await session.scalar(select(func.count()).select_from(Parent)):
            raise SystemExit("Stopped: real parents have signed up in this database, and this would delete everything.")
        await reset_and_seed(session)
    await engine.dispose()
    print("Bookaroo's database is filled with pretend students and books! 🎉")


if __name__ == "__main__":
    asyncio.run(main())
