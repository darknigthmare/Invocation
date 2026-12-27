#pragma once

// Presentation after an authoritative spawn. No engine, timers or save state.
namespace Abyssarium::Ritual
{
struct Frame
{
    int Phase = -1;
    double Progress = 0;
    double Age = 0;
    double Light = 0;
    double Scale = 1;
};

inline double Ease(double X) { return X * X * (3 - 2 * X); }

inline Frame Sample(double Seconds, bool SoftFlashes, bool Motion)
{
    constexpr double Marks[] = {0, 0.55, 1.45, 2.4, 3.6};
    if (!(Seconds >= 0 && Seconds < Marks[4])) return {};
    Frame Out;
    int Phase = 0;
    while (Seconds >= Marks[Phase + 1]) ++Phase;
    Out.Phase = Phase;
    Out.Age = Seconds / Marks[4];
    const double X = (Seconds - Marks[Phase]) / (Marks[Phase + 1] - Marks[Phase]);
    Out.Progress = X;
    if (!Motion) return Out;
    const double P = Ease(X);
    switch (Phase)
    {
        case 0:
            Out.Light = 0.35 * P;
            Out.Scale = 0;
            break;
        case 1:
            Out.Light = X < 0.3 ? 0.35 + 0.65 * Ease(X / 0.3) : 1 - 0.62 * Ease((X - 0.3) / 0.7);
            Out.Scale = P;
            break;
        case 2:
            Out.Light = 0.38 - 0.26 * P;
            break;
        default:
            Out.Light = 0.12 * (1 - P);
    }
    if (SoftFlashes) Out.Light *= 0.15;
    return Out;
}
}
