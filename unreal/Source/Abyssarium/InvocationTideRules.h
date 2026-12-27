#pragma once

// Engine-independent C++17 preview. The server still owns the birth, the
// 64-bit genome, the first immersion and the inventory transaction.
#include <array>
#include <cstddef>
#include <cstdint>

namespace Abyssarium::Tide
{
inline constexpr std::size_t MaxSamples = 256;
struct Point
{
    std::int32_t X;
    std::int32_t Y;
};

enum class Seal { Invalid, Ring, Eight, Trefoil };

// Accept both FIntPoint and a plain integer pair on the same 0..1000 grid.
template <class Sample>
Seal Recognise(const Sample* Path, std::size_t Count)
{
    if (!Path || Count < 7 || Count > MaxSamples) return Seal::Invalid;
    int Left = 1000, Right = 0, Top = 1000, Bottom = 0;
    for (std::size_t I = 0; I < Count; ++I)
    {
        const auto& P = Path[I];
        if (P.X < 0 || P.X > 1000 || P.Y < 0 || P.Y > 1000) return Seal::Invalid;
        if (P.X < Left) Left = P.X;
        if (P.X > Right) Right = P.X;
        if (P.Y < Top) Top = P.Y;
        if (P.Y > Bottom) Bottom = P.Y;
    }
    const int Width = Right - Left, Height = Bottom - Top;
    const int Span = Width > Height ? Width : Height;
    if (Span < 220 || Width * 7 < Span * 2 || Height * 7 < Span * 2) return Seal::Invalid;
    const std::int64_t DX = Path[0].X - Path[Count - 1].X;
    const std::int64_t DY = Path[0].Y - Path[Count - 1].Y;
    if (10000 * (DX * DX + DY * DY) > 26 * Span * 26 * Span) return Seal::Invalid;

    // Integer normalisation, Manhattan perimeter and twice the area as in
    // prototype/tide_trace.py. All normalised coordinates are nonnegative.
    std::array<Point, MaxSamples> Points;
    for (std::size_t I = 0; I < Count; ++I)
    {
        Points[I] = {(Path[I].X - Left) * 1000 / Width, (Path[I].Y - Top) * 1000 / Height};
    }
    int Length = 0, Area = 0;
    bool HasCentre = false;
    auto Abs = [](int X) { return X < 0 ? -X : X; };
    for (std::size_t I = 0; I < Count; ++I)
    {
        const auto& A = Points[I == 0 ? Count - 1 : I - 1];
        const auto& B = Points[I];
        Length += Abs(B.X - A.X) + Abs(B.Y - A.Y);
        Area += A.X * B.Y - B.X * A.Y;
        if (Abs(B.X - 500) <= 180 && Abs(B.Y - 500) <= 180) HasCentre = true;
    }
    auto Winding = [&](int X, int Y)
    {
        int Turns = 0;
        for (std::size_t I = 0; I < Count; ++I)
        {
            const auto& A = Points[I == 0 ? Count - 1 : I - 1];
            const auto& B = Points[I];
            const int Cross = (B.X - A.X) * (Y - A.Y) - (B.Y - A.Y) * (X - A.X);
            if (A.Y <= Y && Y < B.Y && Cross > 0) ++Turns;
            if (B.Y <= Y && Y < A.Y && Cross < 0) --Turns;
        }
        return Turns;
    };
    if (Length >= 3900 && Length <= 5500 && Abs(Area) >= 1120000 && Abs(Area) <= 1890000)
    {
        const int Direction = Area > 0 ? 1 : -1;
        if (Winding(500, 500) == Direction && Winding(230, 500) == Direction &&
            Winding(770, 500) == Direction && Winding(500, 230) == Direction &&
            Winding(500, 770) == Direction) return Seal::Ring;
    }
    if (HasCentre && Length >= 5650 && Length <= 7950 && Abs(Area) <= 745000)
    {
        for (int Axis = 0; Axis < 2; ++Axis)
        {
            const int Turn = Winding(220, 500);
            if (Abs(Turn) == 1 && Winding(780, 500) == -Turn &&
                Winding(220, 335) == Turn && Winding(780, 335) == -Turn &&
                Winding(220, 665) == Turn && Winding(780, 665) == -Turn)
                return Seal::Eight;
            // Transpose the path itself, so points exactly on a probe use the
            // same half-open edge convention in both orientations.
            // Restore the original axes before testing the three-lobed seal.
            for (std::size_t I = 0; I < Count; ++I)
                Points[I] = {Points[I].Y, Points[I].X};
        }
    }
    // Keep the original three signatures ahead of the sparse fallback.
    int StartRing = 0, EndRing = 0, Visits = 0;
    for (std::size_t I = 0; I < Count; ++I)
    {
        const int X = Points[I].X - 500, Y = Points[I].Y - 500;
        const int Radius = X * X + Y * Y;
        const int Ring = Radius <= 235 * 235 ? -1 : Radius >= 340 * 340 ? 1 : 0;
        if (!Ring || Ring == EndRing) continue;
        if (!StartRing) StartRing = Ring;
        EndRing = Ring;
        ++Visits;
    }
    if (StartRing && StartRing == EndRing) --Visits;
    const int Lobes = Visits / 2;
    const bool Eight = Lobes == 2 && Length >= 4000 && Length <= 8500 && Abs(Area) <= 440000;
    const bool Trefoil = Lobes == 3 && Length >= 4500 && Length <= 7650 &&
                         Abs(Area) >= 280000 && Abs(Area) <= 920000;
    const bool Legacy = Length >= 4500 && Length <= 7200 && Abs(Area) >= 350000 && Abs(Area) <= 900000;
    if (!Eight && !Trefoil && !Legacy) return Seal::Invalid;

    // The same 15-degree samples as tide_trace.py, quantised once.
    constexpr Point Probes[] = {
        {800, 500}, {790, 578}, {760, 650}, {712, 712}, {650, 760}, {578, 790},
        {500, 800}, {422, 790}, {350, 760}, {288, 712}, {240, 650}, {210, 578},
        {200, 500}, {210, 422}, {240, 350}, {288, 288}, {350, 240}, {422, 210},
        {500, 200}, {578, 210}, {650, 240}, {712, 288}, {760, 350}, {790, 422}
    };
    std::array<int, 24> Hits{};
    int Total = 0, Positive = 0;
    for (std::size_t I = 0; I < Hits.size(); ++I)
    {
        const int Hit = Winding(Probes[I].X, Probes[I].Y);
        if (Abs(Hit) > 1) return Seal::Invalid;
        Hits[I] = Hit;
        Total += Abs(Hit);
        if (Hit > 0) ++Positive;
    }
    const bool Aligned = Area > 0 ? Positive == Total : Positive == 0;
    if (Legacy && Aligned && Total >= 5 && Total <= 13)
    {
        int First = -1, Last = -1, Starts = 0;
        bool Spread = true;
        for (std::size_t I = 0; I < Hits.size(); ++I)
        {
            if (!Hits[I] || Hits[(I + 23) % 24]) continue;
            const int Index = static_cast<int>(I);
            if (First < 0) First = Index;
            else if (Index - Last < 5 || Index - Last > 11) Spread = false;
            Last = Index;
            ++Starts;
        }
        const int Gap = First + 24 - Last;
        if (Starts == 3 && Spread && Gap >= 5 && Gap <= 11) return Seal::Trefoil;
    }
    if (Eight)
    {
        if (Total < 6 || Total > 20 || Positive == 0 || Positive == Total) return Seal::Invalid;
    }
    else if (!Trefoil || Total < 4 || Total > 14 || !Aligned) return Seal::Invalid;

    // Centres in half sectors, including a lobe straddling zero degrees.
    int First = -1, Last = -1, Counted = 0;
    const int Low = Eight ? 18 : 7, High = Eight ? 30 : 24;
    for (std::size_t I = 0; I < Hits.size(); ++I)
    {
        if (!Hits[I] || Hits[(I + 23) % 24] == Hits[I]) continue;
        std::size_t WidthOfArc = 1;
        while (Hits[(I + WidthOfArc) % 24] == Hits[I]) ++WidthOfArc;
        if (Eight ? WidthOfArc < 2 : WidthOfArc > 6) return Seal::Invalid;
        const int Centre = static_cast<int>(2 * I + WidthOfArc - 1);
        if (First < 0) First = Centre;
        else if (Centre - Last < Low || Centre - Last > High) return Seal::Invalid;
        Last = Centre;
        ++Counted;
    }
    const int Gap = First + 48 - Last;
    if (Counted != Lobes || Gap < Low || Gap > High) return Seal::Invalid;
    return Eight ? Seal::Eight : Seal::Trefoil;
}

struct Stock
{
    int OpenIchorMl;
    int OpenEctoplasmMl;
    int SealedIchor;
    int SealedEctoplasm;
    int Obsidian;
};

struct Preview
{
    const char* Error = nullptr;
    const char* Motif = "";
    const char* Palette = "";
    const char* Tail = "";
    int Eyes = 0;
    int ScalePercent = 0;
    int StabilityPercent = 0;
    int Pollution = 0;
    Stock After{};
};

inline Preview Evaluate(Seal Motif, int IchorMl, int Turns, const Stock& Before)
{
    Preview Result;
    Result.After = Before;
    if (Motif != Seal::Ring && Motif != Seal::Eight && Motif != Seal::Trefoil) Result.Error = "Invalid tide trace";
    else if (IchorMl < 20 || IchorMl > 80) Result.Error = "Invalid tide dose";
    else if (Turns < 0 || Turns > 8) Result.Error = "Invalid tide turns";
    else if (Before.OpenIchorMl < 0 || Before.OpenIchorMl >= 100 ||
             Before.OpenEctoplasmMl < 0 || Before.OpenEctoplasmMl >= 100 ||
             Before.SealedIchor < 0 || Before.SealedEctoplasm < 0 || Before.Obsidian < 0)
        Result.Error = "Invalid tide inventory";
    if (Result.Error) return Result;

    const bool Ring = Motif == Seal::Ring;
    Result.Motif = Ring ? "ring" : Motif == Seal::Trefoil ? "trefoil" : "eight";
    Result.Palette = IchorMl < 45 ? "verdigris" : IchorMl > 55 ? "ember" : "violet";
    Result.Pollution = 10 * (Turns < 4 ? 4 - Turns : Turns - 4);
    Result.StabilityPercent = 100 - Result.Pollution;
    Result.Tail = Result.Pollution >= 20 ? "spined" : "long";
    Result.Eyes = Ring ? 2 : 4;
    Result.ScalePercent = Ring ? 100 : Motif == Seal::Trefoil ? 150 : 125;

    const int Ichor = Before.OpenIchorMl - IchorMl;
    const int Ectoplasm = Before.OpenEctoplasmMl - (100 - IchorMl);
    if (!Before.Obsidian) Result.Error = "Missing tide catalyst";
    else if ((Ichor < 0 && !Before.SealedIchor) || (Ectoplasm < 0 && !Before.SealedEctoplasm))
        Result.Error = "Missing astral vial";
    if (!Result.Error)
    {
        Result.After = {Ichor < 0 ? Ichor + 100 : Ichor, Ectoplasm < 0 ? Ectoplasm + 100 : Ectoplasm,
                        Before.SealedIchor - (Ichor < 0), Before.SealedEctoplasm - (Ectoplasm < 0),
                        Before.Obsidian - 1};
    }
    return Result;
}
}
