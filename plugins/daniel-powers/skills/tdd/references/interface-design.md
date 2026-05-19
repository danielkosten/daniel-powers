# Interface design for testability

Good interfaces make tests natural:

1. **Accept dependencies; do not create them inside the behavior.**
2. **Return results where practical; avoid hiding the only observable outcome in
   side effects.**
3. **Keep the public surface small.** Fewer methods and simpler parameters make
   both code and tests easier to reason about.
