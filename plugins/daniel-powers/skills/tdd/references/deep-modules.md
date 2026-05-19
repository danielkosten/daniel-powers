# Deep modules

A deep module has a **small interface** with substantial implementation hidden
behind it. Prefer fewer methods, simpler parameters, and more internal
complexity over a wide surface that merely passes data through.

When designing for testability, ask:

- can I reduce the number of methods;
- can I simplify the parameters;
- can I hide more complexity inside the module?
