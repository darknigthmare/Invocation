#pragma once

// Engine-independent hour and shortest light sequence for the Dream Aviary.
#include <array>

namespace Abyssarium::Dream
{
inline constexpr int Routes[3][3] = {{0, 2, 1}, {1, 0, 2}, {2, 2, 0}};
inline constexpr const char* Palettes[3] = {"verdigris", "ember", "violet"};

struct Nest
{
    int Kind = -1; // Empty. Occupied nests use 0 moon, 1 sun or 2 star.
    int Step = 0;
};

using Nests = std::array<Nest, 3>;
using Steps = std::array<int, 3>;

struct Preview
{
    const char* Error = nullptr;
    Steps After{};
    Steps Light{};
    Steps Required{};
    // Each useful hour advances at least one of the nine remaining stages.
    int Hours = 0;
    std::array<int, 9> Sequence{};
};

constexpr bool Valid(Nest Slot)
{
    if (Slot.Kind == -1) return Slot.Step == 0;
    return Slot.Kind >= 0 && Slot.Kind < 3 && Slot.Step >= 0 && Slot.Step <= 3;
}

constexpr int Symbol(Nest Slot)
{
    return Slot.Kind < 0 || Slot.Step == 3 ? -1 : Routes[Slot.Kind][Slot.Step];
}

constexpr Steps Advance(const Nests& Slots, Steps Current, int Prism)
{
    for (int I = 0; I < 3; ++I)
    {
        if (Symbol({Slots[I].Kind, Current[I]}) == (I + Prism) % 3) ++Current[I];
    }
    return Current;
}

constexpr int Code(const Steps& Value)
{
    return 16 * Value[0] + 4 * Value[1] + Value[2];
}

inline Preview Evaluate(const Nests& Slots, int Prism)
{
    Preview Result;
    if (Prism < 0 || Prism > 2)
    {
        Result.Error = "Invalid dream prism";
        return Result;
    }
    Steps Initial{};
    for (int I = 0; I < 3; ++I)
    {
        if (!Valid(Slots[I]))
        {
            Result.Error = "Invalid dream nest";
            return Result;
        }
        Result.Light[I] = (I + Prism) % 3;
        Result.Required[I] = Symbol(Slots[I]);
        Initial[I] = Slots[I].Step;
    }
    Result.After = Advance(Slots, Initial, Prism);

    // Empty nests are terminal in the search but keep step zero on screen.
    for (int I = 0; I < 3; ++I)
        if (Slots[I].Kind == -1) Initial[I] = 3;

    // Breadth-first search. Each triple is enqueued once. For equal lengths,
    // start with the current setting and rotate forward, as in the web client.
    struct Visit { Steps State; int Parent; int Setting; };
    std::array<Visit, 64> Queue{};
    std::array<bool, 64> Seen{};
    Queue[0] = {Initial, -1, Prism};
    Seen[Code(Initial)] = true;
    int Count = 1;
    for (int Head = 0; Head < Count; ++Head)
    {
        const auto& Current = Queue[Head];
        if (Code(Current.State) == 63)
        {
            for (int I = Head; I != 0; I = Queue[I].Parent) ++Result.Hours;
            int Write = Result.Hours;
            for (int I = Head; I != 0; I = Queue[I].Parent)
                Result.Sequence[--Write] = Queue[I].Setting;
            return Result;
        }
        for (int J = 0; J < 3; ++J)
        {
            const int Setting = (Current.Setting + J) % 3;
            const auto Next = Advance(Slots, Current.State, Setting);
            if (Seen[Code(Next)]) continue;
            Seen[Code(Next)] = true;
            Queue[Count++] = {Next, Head, Setting};
        }
    }
    Result.Error = "No dream sequence";
    return Result;
}
}
