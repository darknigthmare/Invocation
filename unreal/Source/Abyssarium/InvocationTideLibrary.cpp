#include "InvocationTideLibrary.h"
#include "InvocationTideRules.h"
#include "InvocationInventory.h"

FInvocationTidePreview UInvocationTideLibrary::PreviewTide(
    const UInvocationInventory* Inventory, int32 OpenIchorMl, int32 OpenEctoplasmMl,
    int32 IchorMl, int32 Turns, const TArray<FIntPoint>& Path)
{
    FInvocationTidePreview Output;
    if (!IsValid(Inventory))
    {
        Output.Error = TEXT("Invalid tide inventory");
        return Output;
    }

    namespace Rules = Abyssarium::Tide;
    const Rules::Stock Before{
        OpenIchorMl, OpenEctoplasmMl, Inventory->Quantity(TEXT("LIQ-001")),
        Inventory->Quantity(TEXT("LIQ-002")), Inventory->Quantity(TEXT("MIN-001"))
    };
    const auto Motif = Rules::Recognise(Path.GetData(), static_cast<std::size_t>(Path.Num()));
    const auto Result = Rules::Evaluate(Motif, IchorMl, Turns, Before);
    Output.bReady = Result.Error == nullptr;
    if (Result.Error) Output.Error = UTF8_TO_TCHAR(Result.Error);
    Output.Motif = UTF8_TO_TCHAR(Result.Motif);
    Output.Palette = UTF8_TO_TCHAR(Result.Palette);
    Output.Tail = UTF8_TO_TCHAR(Result.Tail);
    Output.Eyes = Result.Eyes;
    Output.ScalePercent = Result.ScalePercent;
    Output.StabilityPercent = Result.StabilityPercent;
    Output.Pollution = Result.Pollution;
    Output.OpenIchorMlAfter = Result.After.OpenIchorMl;
    Output.OpenEctoplasmMlAfter = Result.After.OpenEctoplasmMl;
    Output.SealedIchorAfter = Result.After.SealedIchor;
    Output.SealedEctoplasmAfter = Result.After.SealedEctoplasm;
    Output.ObsidianAfter = Result.After.Obsidian;
    return Output;
}
