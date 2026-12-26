#pragma once

// Engine-independent preview of prototype/mirror.py and World.mirror_*.
#include <charconv>
#include <cstdint>
#include <string_view>

namespace Abyssarium::Mirror
{
enum class Phase : std::uint8_t { Idle, Scan, Clear, Crossing };
enum class Command : std::uint8_t { Open, Prism, Pulse, ChooseLeft, ChooseRight, Advance, Cancel };
inline constexpr int MaxMistakes = 1000000000;
inline constexpr int Steps = 4;

struct Dossier
{
    Phase Stage = Phase::Idle;
    bool Prism = false;
    bool Pulse = false;
    int Mistakes = 0;
    int Step = 0;
};

struct Conditions
{
    bool Exploring;
    bool Known;
    bool Compatible;
    bool Powered;
    bool OccupiedByOther;
    bool PackEnabled;
};

struct Reading
{
    int Symbol = -1;
    int Beats = -1;
};

struct Display
{
    Reading Target;
    Reading Left;
    Reading Right;
};

struct Preview
{
    Dossier After;
    const char* Error = nullptr;
    bool Missed = false;
    // A non-negative side requests the final transfer or in-place inspection.
    int ReportSide = -1;
};

// Blueprint integers are signed. Import the frozen genome as canonical decimal.
inline bool ParseSeed(std::string_view Text, std::uint64_t& Out)
{
    if (Text.empty() || Text.size() > 20 || (Text.size() > 1 && Text[0] == '0')) return false;
    const auto* End = Text.data() + Text.size();
    std::uint64_t Value = 0;
    const auto Result = std::from_chars(Text.data(), End, Value);
    if (Result.ec != std::errc{} || Result.ptr != End) return false;
    Out = Value;
    return true;
}

constexpr int OriginalSide(std::uint64_t Seed)
{
    return static_cast<int>(Seed % 2);
}

constexpr Display Readings(std::uint64_t Seed, Dossier State)
{
    if (State.Stage == Phase::Idle) return {};
    const int Symbol = static_cast<int>(Seed / 2 % 4);
    const int Pulse = static_cast<int>(Seed / 8 % 3);
    const Reading Target{Symbol, 2 + Pulse};
    const Reading Original{State.Prism ? Symbol : -1, State.Pulse ? Target.Beats : -1};
    const Reading Double{
        State.Prism ? (Symbol + 1 + static_cast<int>(Seed / 24 % 3)) % 4 : -1,
        State.Pulse ? 2 + (Pulse + 1 + static_cast<int>(Seed / 72 % 2)) % 3 : -1
    };
    return OriginalSide(Seed) == 0 ? Display{Target, Original, Double} : Display{Target, Double, Original};
}

constexpr bool Valid(Dossier State)
{
    if (State.Mistakes < 0 || State.Mistakes > MaxMistakes) return false;
    switch (State.Stage)
    {
        case Phase::Idle: return !State.Prism && !State.Pulse && !State.Step && !State.Mistakes;
        case Phase::Scan: return State.Step == 0;
        case Phase::Clear: return State.Prism && State.Pulse && State.Step == 0;
        case Phase::Crossing: return State.Prism && State.Pulse && State.Step > 0 && State.Step < Steps;
    }
    return false;
}

constexpr bool BlocksTransfer(Dossier State, bool SameSubject, bool SameRoom)
{
    return State.Stage != Phase::Idle && (SameSubject || SameRoom);
}

constexpr Preview Evaluate(std::uint64_t Seed, Dossier Before, Command Action, Conditions Room)
{
    if (!Valid(Before)) return {Before, "Invalid mirror dossier"};
    if (Action == Command::Cancel)
    {
        if (Room.Exploring) return {Before, "Already exploring"};
        if (Before.Stage == Phase::Idle) return {Before, "Wrong mirror stage"};
        return {Dossier{}};
    }
    if (Action == Command::Open && Before.Stage != Phase::Idle) return {Before, "Mirror reserved"};
    if (Action != Command::Open && Before.Stage == Phase::Idle) return {Before, "Wrong mirror stage"};
    if (Action == Command::Advance && Before.Stage == Phase::Scan) return {Before, "Wrong mirror stage"};
    if (Action != Command::Open && Action != Command::Advance && Before.Stage != Phase::Scan) return {Before, "Wrong mirror stage"};
    if (Room.Exploring) return {Before, "Already exploring"};
    if (!Room.Known) return {Before, "Unknown specimen"};
    if (!Room.Compatible) return {Before, "Incompatible habitat"};
    if (!Room.Powered) return {Before, "Habitat unpowered"};
    if (Room.OccupiedByOther) return {Before, "Habitat occupied"};
    if (!Room.PackEnabled) return {Before, "Unavailable archetype"};

    Dossier Next = Before;
    switch (Action)
    {
        case Command::Open: Next.Stage = Phase::Scan; break;
        case Command::Prism: Next.Prism = true; break;
        case Command::Pulse: Next.Pulse = true; break;
        case Command::ChooseLeft:
        case Command::ChooseRight:
            if (!Before.Prism || !Before.Pulse) return {Before, "Missing mirror readings"};
            if ((Action == Command::ChooseRight ? 1 : 0) != OriginalSide(Seed))
            {
                if (Next.Mistakes < MaxMistakes) ++Next.Mistakes;
                Next.Prism = Next.Pulse = false;
                return {Next, nullptr, true};
            }
            Next.Stage = Phase::Clear;
            break;
        case Command::Advance:
            if (++Next.Step == Steps) return {Dossier{}, nullptr, false, OriginalSide(Seed)};
            Next.Stage = Phase::Crossing;
            break;
        default: return {Before, "Invalid mirror command"};
    }
    return {Next};
}
}
