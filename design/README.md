# Design

This folder is the visual source of truth for Grandpa Shop. Web and Android read it. They do not invent a second palette, type scale, or page-turn.

- [tokens.json](tokens.json) holds colour in a light and a dark set, the contrast pairs those colours must meet, type, spacing, radius, and motion.
- [guidelines.md](guidelines.md) says how those tokens are used, including the binder page-turn.

The body font is the system stack, and no font file is bundled. The web build writes every token into the page head as a CSS custom property.
