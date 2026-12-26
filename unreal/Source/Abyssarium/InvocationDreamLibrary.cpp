#include "InvocationDreamLibrary.h"
#include "InvocationDreamRules.h"

FInvocationDreamPreview UInvocationDreamLibrary::PreviewDream(
    const TArray<FInvocationDreamNest>& Nests, int32 Prism)
{
    namespace Rules = Abyssarium::Dream;
    FInvocationDreamPreview Output;
    if (Nests.Num() != 3)
    {
        Output.Error = TEXT("Expected three dream nests");
        return Output;
    }
    Rules::Nests Slots;
    for (int32 I = 0; I < 3; ++I)
        Slots[I] = {Nests[I].Kind, Nests[I].Step};
    const auto Result = Rules::Evaluate(Slots, Prism);
    if (Result.Error)
    {
        Output.Error = UTF8_TO_TCHAR(Result.Error);
        return Output;
    }
    Output.bValid = true;
    for (int32 I = 0; I < 3; ++I)
    {
        Output.Light.Add(Result.Light[I]);
        Output.Required.Add(Result.Required[I]);
        Output.StepAfterHour.Add(Result.After[I]);
        const int32 Kind = Slots[I].Kind;
        Output.Palettes.Add(Kind < 0 ? TEXT("") : UTF8_TO_TCHAR(Rules::Palettes[Kind]));
    }
    for (int32 I = 0; I < Result.Hours; ++I)
        Output.ShortestSequence.Add(Result.Sequence[I]);
    return Output;
}
