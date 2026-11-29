import "server-only";
import type { PromptPack } from "./types";

export const POP_CULTURE_PACK: PromptPack = {
  id: "pop-culture",
  name: "Pop culture",
  theme: "Movies, TV, and music: the Beatles, Friends, James Bond, Star Wars, and more",
  prompts: [
    {
      text: "Name one of the Beatles",
      answers: [
        { text: "John Lennon", aliases: ["John", "Lennon"] },
        { text: "Paul McCartney", aliases: ["Paul", "McCartney", "Macca"] },
        { text: "George Harrison", aliases: ["George", "Harrison"] },
        { text: "Ringo Starr", aliases: ["Ringo", "Starr", "Richard Starkey"] },
      ],
    },
    {
      text: "Name a Spice Girl",
      answers: [
        { text: "Victoria Beckham", aliases: ["Posh Spice", "Posh", "Victoria Adams", "Victoria"] },
        { text: "Mel B", aliases: ["Scary Spice", "Scary", "Melanie Brown", "Melanie B"] },
        { text: "Emma Bunton", aliases: ["Baby Spice", "Baby", "Emma"] },
        { text: "Mel C", aliases: ["Sporty Spice", "Sporty", "Melanie Chisholm", "Melanie C"] },
        { text: "Geri Halliwell", aliases: ["Ginger Spice", "Ginger", "Geri Horner", "Geri"] },
      ],
    },
    {
      text: "Name one of the six main characters on Friends",
      answers: [
        { text: "Rachel", aliases: ["Rachel Green"] },
        { text: "Monica", aliases: ["Monica Geller"] },
        { text: "Phoebe", aliases: ["Phoebe Buffay", "Regina Phalange"] },
        { text: "Joey", aliases: ["Joey Tribbiani"] },
        { text: "Chandler", aliases: ["Chandler Bing"] },
        { text: "Ross", aliases: ["Ross Geller"] },
      ],
    },
    {
      text: "Name one of the five Simpsons at home",
      answers: [
        { text: "Homer", aliases: ["Homer Simpson", "Homer J Simpson"] },
        { text: "Marge", aliases: ["Marge Simpson", "Marjorie"] },
        { text: "Bart", aliases: ["Bart Simpson", "Bartholomew"] },
        { text: "Lisa", aliases: ["Lisa Simpson"] },
        { text: "Maggie", aliases: ["Maggie Simpson"] },
      ],
    },
    {
      text: "Name a Harry Potter book",
      answers: [
        {
          text: "Philosopher's Stone",
          aliases: [
            "Harry Potter and the Philosopher's Stone",
            "Sorcerer's Stone",
            "Harry Potter and the Sorcerer's Stone",
            "Book 1",
          ],
        },
        {
          text: "Chamber of Secrets",
          aliases: ["Harry Potter and the Chamber of Secrets", "Book 2"],
        },
        {
          text: "Prisoner of Azkaban",
          aliases: ["Harry Potter and the Prisoner of Azkaban", "Book 3"],
        },
        {
          text: "Goblet of Fire",
          aliases: ["Harry Potter and the Goblet of Fire", "Book 4"],
        },
        {
          text: "Order of the Phoenix",
          aliases: ["Harry Potter and the Order of the Phoenix", "Book 5"],
        },
        {
          text: "Half-Blood Prince",
          aliases: ["Harry Potter and the Half-Blood Prince", "Book 6"],
        },
        {
          text: "Deathly Hallows",
          aliases: ["Harry Potter and the Deathly Hallows", "Book 7"],
        },
      ],
    },
    {
      text: "Name an actor who has played James Bond in the Eon films",
      answers: [
        { text: "Sean Connery", aliases: ["Sean", "Connery"] },
        { text: "Roger Moore", aliases: ["Roger", "Moore"] },
        { text: "Pierce Brosnan", aliases: ["Pierce", "Brosnan"] },
        { text: "Daniel Craig", aliases: ["Daniel", "Craig"] },
        { text: "Timothy Dalton", aliases: ["Timothy", "Dalton"] },
        { text: "George Lazenby", aliases: ["George", "Lazenby"] },
      ],
    },
    {
      text: "Name a Star Wars saga film",
      answers: [
        { text: "A New Hope", aliases: ["Star Wars", "Episode IV", "Episode 4"] },
        {
          text: "The Empire Strikes Back",
          aliases: ["Episode V", "Episode 5", "Empire"],
        },
        { text: "Return of the Jedi", aliases: ["Episode VI", "Episode 6", "ROTJ"] },
        { text: "The Phantom Menace", aliases: ["Episode I", "Episode 1", "TPM"] },
        { text: "Attack of the Clones", aliases: ["Episode II", "Episode 2", "AOTC"] },
        { text: "Revenge of the Sith", aliases: ["Episode III", "Episode 3", "ROTS"] },
        { text: "The Force Awakens", aliases: ["Episode VII", "Episode 7", "TFA"] },
        { text: "The Last Jedi", aliases: ["Episode VIII", "Episode 8", "TLJ"] },
        {
          text: "The Rise of Skywalker",
          aliases: ["Episode IX", "Episode 9", "TROS"],
        },
      ],
    },
  ],
};
