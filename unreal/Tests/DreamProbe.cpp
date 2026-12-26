#include "InvocationDreamRules.h"
#include <iostream>

int main()
{
    using namespace Abyssarium::Dream;
    int Prism = 0;
    while (std::cin >> Prism)
    {
        Nests Slots;
        for (auto& Slot : Slots)
            if (!(std::cin >> Slot.Kind >> Slot.Step)) return 1;
        const auto P = Evaluate(Slots, Prism);
        if (P.Error)
        {
            std::cout << P.Error << '\n';
            continue;
        }
        for (int I = 0; I < 3; ++I)
        {
            const int Kind = Slots[I].Kind;
            std::cout << P.Light[I] << ' ' << P.Required[I] << ' ' << P.After[I] << ' '
                      << (Kind < 0 ? "-" : Palettes[Kind]) << ' ';
        }
        std::cout << P.Hours;
        for (int I = 0; I < P.Hours; ++I) std::cout << ' ' << P.Sequence[I];
        std::cout << '\n';
    }
    return std::cin.eof() ? 0 : 1;
}
