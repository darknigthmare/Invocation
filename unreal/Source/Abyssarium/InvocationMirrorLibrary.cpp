#include "InvocationMirrorLibrary.h"
#include "InvocationMirrorRules.h"
#include "InvocationCreature.h"
#include "InvocationHabitat.h"

namespace
{
Abyssarium::Mirror::Dossier MirrorState(const FInvocationMirrorDossier& Held)
{
    return {static_cast<Abyssarium::Mirror::Phase>(Held.Stage), Held.bPrism,
            Held.bPulse, Held.Mistakes, Held.Step};
}
}

bool UInvocationMirrorLibrary::MirrorBlocksTransfer(
    const FInvocationMirrorDossier& Held, AInvocationCreature* Subject, AInvocationHabitat* Destination)
{
    return Abyssarium::Mirror::BlocksTransfer(
        MirrorState(Held), Held.Subject.Get() == Subject, Held.Destination.Get() == Destination);
}

FInvocationMirrorPreview UInvocationMirrorLibrary::PreviewMirror(
    const FInvocationMirrorDossier& Before, EInvocationMirrorCommand Action,
    AInvocationCreature* Subject, AInvocationHabitat* Destination, const FString& SeedDecimal,
    bool bPackEnabled, bool bExploring)
{
    namespace Rules = Abyssarium::Mirror;
    FInvocationMirrorPreview Output;
    Output.After = Before;
    const bool bOpening = Before.Stage == EInvocationMirrorPhase::Idle &&
                          Action == EInvocationMirrorCommand::Open;
    if (!bOpening)
    {
        Subject = Before.Subject.Get();
        Destination = Before.Destination.Get();
    }
    const FString& Decimal = bOpening ? SeedDecimal : Before.SeedDecimal;
    std::uint64_t Seed = 0;
    if ((bOpening || Before.Stage != EInvocationMirrorPhase::Idle) &&
        (Action != EInvocationMirrorCommand::Cancel || bExploring) && !Rules::ParseSeed(TCHAR_TO_UTF8(*Decimal), Seed))
    {
        Output.Error = TEXT("Invalid mirror seed");
        return Output;
    }

    const bool bRoom = IsValid(Destination);
    const Rules::Conditions Room{
        bExploring, IsValid(Subject),
        bRoom && IsValid(Subject) && Destination->AllowedRig == Subject->Rig,
        bRoom && Destination->Powered,
        bRoom && IsValid(Destination->Occupant.Get()) && Destination->Occupant.Get() != Subject,
        bPackEnabled
    };
    const auto Result = Rules::Evaluate(Seed, MirrorState(Before), static_cast<Rules::Command>(Action), Room);
    Output.bAccepted = Result.Error == nullptr;
    if (Result.Error) Output.Error = UTF8_TO_TCHAR(Result.Error);
    Output.bMissed = Result.Missed;
    Output.ReportSide = Result.ReportSide;
    Output.bComplete = Result.ReportSide >= 0;
    if (Result.After.Stage == Rules::Phase::Idle)
    {
        Output.After = FInvocationMirrorDossier{};
        return Output;
    }
    Output.After.Subject = Subject;
    Output.After.Destination = Destination;
    Output.After.SeedDecimal = Decimal;
    Output.After.Stage = static_cast<EInvocationMirrorPhase>(Result.After.Stage);
    Output.After.bPrism = Result.After.Prism;
    Output.After.bPulse = Result.After.Pulse;
    Output.After.Mistakes = Result.After.Mistakes;
    Output.After.Step = Result.After.Step;
    const auto Board = Rules::Readings(Seed, Result.After);
    Output.TargetSymbol = Board.Target.Symbol;
    Output.TargetBeats = Board.Target.Beats;
    Output.LeftSymbol = Board.Left.Symbol;
    Output.LeftBeats = Board.Left.Beats;
    Output.RightSymbol = Board.Right.Symbol;
    Output.RightBeats = Board.Right.Beats;
    return Output;
}
