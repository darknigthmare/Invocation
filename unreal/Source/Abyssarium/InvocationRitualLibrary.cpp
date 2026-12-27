#include "InvocationRitualLibrary.h"
#include "InvocationRitualClock.h"

FInvocationRitualFrame UInvocationRitualLibrary::SampleManifestation(double Seconds, bool bSoftFlashes, bool bMotion)
{
    const auto Sample = Abyssarium::Ritual::Sample(Seconds, bSoftFlashes, bMotion);
    FInvocationRitualFrame Result;
    Result.Phase = Sample.Phase;
    Result.PhaseProgress = Sample.Progress;
    Result.NormalizedAge = Sample.Age;
    Result.LightFactor = Sample.Light;
    Result.VisualScale = Sample.Scale;
    return Result;
}
