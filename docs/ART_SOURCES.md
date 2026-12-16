# Where the paintings come from

All eight files in `apps/web/public/art/` are public domain, according to their Wikimedia Commons pages. Each is the 960 px wide copy, downloaded on 13 December 2026. File names are the ids in `apps/web/src/lib/artworks.ts`.

| Painting | Artist | Wikimedia Commons file |
|----------|--------|------------------------|
| Water Lilies | Claude Monet | `Claude Monet - Water Lilies - 1906, Ryerson.jpg` |
| The Bedroom | Vincent van Gogh | `Vincent van Gogh - The Bedroom - Google Art Project.jpg` |
| A Sunday on La Grande Jatte | Georges Seurat | `A Sunday on La Grande Jatte, Georges Seurat, 1884.jpg` |
| Stacks of Wheat | Claude Monet | `Claude Monet - Stacks of Wheat (End of Summer) - 1985.1103 - Art Institute of Chicago.jpg` |
| The Poet's Garden | Vincent van Gogh | `Vincent van Gogh - The Poet's Garden - 1933.433 - Art Institute of Chicago.jpg` |
| Cliff Walk at Pourville | Claude Monet | `Claude Monet - Cliff Walk at Pourville - Google Art Project.jpg` |
| Seascape | Pierre-Auguste Renoir | `Pierre-Auguste Renoir - Seascape - 1922.438 - Art Institute of Chicago.jpg` |
| The Water Fan | Winslow Homer | `Winslow Homer - The Water Fan.jpg` |

The three photos in `apps/web/public/art/frames/` show gold frames with calligraphy. Ibadullah supplied them. They are **not** public domain: they carry a "ZK" logo and the artist's signature. We cut out the frame and covered the flowers and lamps in front of it. The logo, the signature and the writing were not changed.

The drawings in `apps/web/public/art/dummy/` are our own. They only show if a painting file can't load.
