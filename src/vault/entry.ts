export const CATEGORIES = ['Bank', 'Work', 'Social', 'Home'] as const;
export type Category = (typeof CATEGORIES)[number];

export const TILE_COLORS = ['#B5341F', '#1F6FBF', '#B53A6A', '#8A4BB8', '#177A5B', '#9A5B0C'] as const;

/** What the person fills in. */
export type EntryInput = {
  title: string;
  username: string;
  password: string;
  website: string;
  notes: string;
  category: Category;
  color: string;
};

/** A saved entry. Times are milliseconds since 1970. */
export type Entry = EntryInput & {
  id: string;
  /** A downloaded site icon as a data: address, or null. Only filled when the person turned site icons on. */
  icon: string | null;
  createdAt: number;
  updatedAt: number;
};
