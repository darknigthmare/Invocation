#include "Misc/AutomationTest.h"

#if WITH_DEV_AUTOMATION_TESTS

#include "InvocationAltar.h"
#include "InvocationCreature.h"
#include "InvocationHabitat.h"
#include "InvocationManifestationComponent.h"
#include "InvocationManifestationWidget.h"
#include "InvocationRitualModels.h"
#include "InvocationSealComponent.h"
#include "InvocationRitualStage.h"
#include "Engine/StaticMesh.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/World.h"
#include "Misc/ScopeExit.h"
#include "Sound/SoundWave.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FInvocationManifestationDefaults,
    "Abyssarium.Manifestation.Defaults", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FInvocationManifestationDefaults::RunTest(const FString& Parameters)
{
    const auto* Defaults = GetDefault<UInvocationManifestationComponent>();
    TestEqual(TEXT("Eight cosmetic families"), Defaults->Styles.Num(), 8);
    TestNotNull(TEXT("Native readout"), Defaults->WidgetClass.Get());
    for (const auto& Pair : Defaults->Styles)
    {
        TestEqual(*Pair.Key.ToString(), Pair.Value.Cues.Num(), 4);
        for (const auto& Cue : Pair.Value.Cues) TestFalse(TEXT("Caption provided"), Cue.Caption.IsEmpty());
    }
    TestEqual(TEXT("Echo overrides rig"), UInvocationRitualLibrary::ManifestationSignature(TEXT("INF-3"), true),
        FName(TEXT("spectral")));
    TestEqual(TEXT("Half-open boundary"), UInvocationRitualLibrary::SampleManifestation(.55, false, true).Phase, 1);
    TestEqual(TEXT("End is idle"), UInvocationRitualLibrary::SampleManifestation(3.6, false, true).Phase, -1);

    UInvocationManifestationAudioBank* Bank = NewObject<UInvocationManifestationAudioBank>();
    USoundWave* Wave = NewObject<USoundWave>();
    Bank->Sounds.Add(FName(TEXT("SW_Ritual_spectral_apparition")), Wave);
    const FName Spectral(TEXT("spectral"));
    TestTrue(TEXT("Exact sound slot"), Bank->FindCue(Spectral, 1) == Wave);
    TestNull(TEXT("Missing clip"), Bank->FindCue(Spectral, 0));
    TestNull(TEXT("Idle"), Bank->FindCue(Spectral, -1));
    TestNull(TEXT("Past end"), Bank->FindCue(Spectral, 4));
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FInvocationManifestationTransfer,
    "Abyssarium.Manifestation.Transfer", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FInvocationManifestationTransfer::RunTest(const FString& Parameters)
{
    UWorld* World = UWorld::CreateWorld(EWorldType::Game, false);
    if (!TestNotNull(TEXT("Transient test world"), World)) return false;
    ON_SCOPE_EXIT { World->DestroyWorld(false); };

    auto* Altar = World->SpawnActor<AInvocationAltar>();
    auto* Resident = World->SpawnActor<AInvocationCreature>(FVector(300, 0, 100), FRotator::ZeroRotator);
    auto* Cell = World->SpawnActor<AInvocationHabitat>(FVector(600, 0, 0), FRotator::ZeroRotator);
    if (!TestNotNull(TEXT("Altar"), Altar) || !TestNotNull(TEXT("Resident"), Resident) ||
        !TestNotNull(TEXT("Cell"), Cell)) return false;
    if (!Resident->InitializeCreature(TEXT("INF-3"), 42)) return false;

    UInvocationManifestationComponent* Presenter = Altar->Manifestation.Get();
    auto* Body = Cast<UStaticMeshComponent>(Resident->GetRootComponent());
    TInlineComponentArray<UStaticMeshComponent*> Meshes;
    Resident->GetComponents(Meshes);
    UStaticMeshComponent* Visual = nullptr;
    for (auto* Mesh : Meshes) if (Mesh->GetAttachParent() == Body) Visual = Mesh;
    if (!TestNotNull(TEXT("Presentation component"), Presenter) || !TestNotNull(TEXT("Collision body"), Body) ||
        !TestNotNull(TEXT("Visual child"), Visual)) return false;
    const FVector BodyScale = Body->GetRelativeScale3D();
    const FVector VisualScale(.8, 1.2, 1.4);
    Visual->SetRelativeScale3D(VisualScale);
    TestFalse(TEXT("Reject root"), Presenter->PlayManifestation(Body, FName(TEXT("infernal"))));
    TestFalse(TEXT("Reject unknown signature"), Presenter->PlayManifestation(Visual, NAME_None));
    Resident->BeginManifestation(Presenter);
    TestTrue(TEXT("Playing"), Presenter->IsPlayingManifestation());
    auto* Inlay = Altar->FindComponentByClass<UInvocationSealComponent>();
    if (!TestNotNull(TEXT("Local glass without a Niagara asset"), Inlay)) return false;
    TestTrue(TEXT("No glass collision"), Inlay->GetCollisionEnabled() == ECollisionEnabled::NoCollision);
    TestEqual(TEXT("One glass section"), Inlay->GetNumSections(), 1);
    const auto* Section = Inlay->GetProcMeshSection(0);
    if (!TestNotNull(TEXT("Seal"), Section)) return false;
    TestEqual(TEXT("All 42 stones"), Section->ProcVertexBuffer.Num(), 42 * 24);
    TestEqual(TEXT("No shared sharp edges"), Section->ProcIndexBuffer.Num(), 336 * 3);
    TestEqual(TEXT("First phase"), Presenter->CurrentFrame.Phase, 0);
    TestTrue(TEXT("Visual hidden at start"), Visual->GetRelativeScale3D().IsNearlyZero());
    TestTrue(TEXT("Body unchanged"), Body->GetRelativeScale3D().Equals(BodyScale));
    Cell->Powered = false;
    TestFalse(TEXT("Unpowered transfer refused"), Cell->Admit(Resident));
    TestTrue(TEXT("Failed transfer retains effects"), Presenter->IsPlayingManifestation());
    Cell->Powered = true;
    TestTrue(TEXT("Immediate transfer"), Cell->Admit(Resident));
    TestFalse(TEXT("Transfer stops playback"), Presenter->IsPlayingManifestation());
    TestFalse(TEXT("Transfer removes local shards"), IsValid(Inlay) && Inlay->IsRegistered());
    TestTrue(TEXT("Exact visual scale restored"), Visual->GetRelativeScale3D().Equals(VisualScale));
    TestEqual(TEXT("No new seed"), Resident->GenomeSeed, 42);

    Presenter->bMotion = false;
    Presenter->Volume = 0.f;
    Resident->BeginManifestation(Presenter);
    TestTrue(TEXT("Reduced motion preserves scale"), Visual->GetRelativeScale3D().Equals(VisualScale));
    TestNull(TEXT("Reduced motion keeps the seal still"), Altar->FindComponentByClass<UInvocationSealComponent>());
    TestTrue(TEXT("Muted still has phases"), Presenter->IsPlayingManifestation());
    Presenter->CancelManifestation();
    Presenter->CancelManifestation();
    TestEqual(TEXT("Idle after repeated cancellation"), Presenter->CurrentFrame.Phase, -1);
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FInvocationManifestationWatch,
    "Abyssarium.Manifestation.Watch", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FInvocationManifestationWatch::RunTest(const FString& Parameters)
{
    auto* Bank = NewObject<UInvocationRitualModels>();
    TArray<FString> Errors;
    TestFalse(TEXT("Empty bank rejected"), Bank->ValidateBindings(Errors));
    TestEqual(TEXT("Three missing models and a missing effect"), Errors.Num(), 4);
    TestEqual(TEXT("No watch variant"), UInvocationRitualModels::Species(NAME_None), 0);
    TestEqual(TEXT("Imp"), UInvocationRitualModels::Species(FName(TEXT("INF-3"))), 1);
    TestEqual(TEXT("Cerberus"), UInvocationRitualModels::Species(FName(TEXT("INF-4"))), 2);
    TestEqual(TEXT("Ghost"), UInvocationRitualModels::Species(FName(TEXT("SPE-1"))), 3);

    UWorld* World = UWorld::CreateWorld(EWorldType::Game, false);
    if (!TestNotNull(TEXT("Transient test world"), World)) return false;
    ON_SCOPE_EXIT { World->DestroyWorld(false); };
    auto* Stage = World->SpawnActor<AInvocationRitualStage>();
    auto* Resident = World->SpawnActor<AInvocationCreature>();
    auto* Cube = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (!TestNotNull(TEXT("Stage"), Stage) || !TestNotNull(TEXT("Resident"), Resident) ||
        !TestNotNull(TEXT("Test geometry"), Cube)) return false;
    Bank->Models.Add(Stage->Archetype, Cube);
    Stage->Manifestation->ModelBank = Bank;
    Stage->ReviewSeconds = .93;
    Stage->PreviewPose();
    const auto Frame = UInvocationRitualLibrary::SampleManifestation(.93, false, true);
    TestTrue(TEXT("Selected mesh"), Stage->Visual->GetStaticMesh() == Cube);
    TestTrue(TEXT("Preview scale"), Stage->Visual->GetRelativeScale3D().Equals(FVector(Frame.VisualScale)));
    TestFalse(TEXT("Preview silent"), Stage->Manifestation->IsPlayingManifestation());
    Stage->PlayRitual();
    TestTrue(TEXT("Stage playback"), Stage->Manifestation->IsPlayingManifestation());
    Stage->StopRitual();
    TestTrue(TEXT("No compounded scale"), Stage->Visual->GetRelativeScale3D().Equals(FVector::OneVector));

    if (!Resident->InitializeCreature(TEXT("INF-3"), 42)) return false;
    auto* Body = CastChecked<UStaticMeshComponent>(Resident->GetRootComponent());
    const FVector BodyScale = Body->GetRelativeScale3D();
    Stage->Manifestation->bMotion = false;
    Resident->BeginManifestation(Stage->Manifestation);
    auto* Visual = Cast<UStaticMeshComponent>(Body->GetChildComponent(0));
    if (!TestNotNull(TEXT("Visual child"), Visual)) return false;
    TestTrue(TEXT("Bound mesh"), Visual->GetStaticMesh() == Cube);
    const FVector Scale = Visual->GetComponentTransform().GetScale3D();
    TestTrue(TEXT("Uniform visual"), Scale.Equals(FVector(Scale.Z)));
    TestTrue(TEXT("Height matches body"), FMath::IsNearlyEqual(Body->Bounds.BoxExtent.Z, Visual->Bounds.BoxExtent.Z));
    TestTrue(TEXT("Body transform preserved"), Body->GetRelativeScale3D().Equals(BodyScale));
    Resident->CancelManifestation();
    return true;
}

// Deliberately separate from asset-free smoke tests. Run after the GLB import
// and assignment of a real Niagara system in the editor.
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FInvocationWatchContent,
    "Abyssarium.Content.Watch", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FInvocationWatchContent::RunTest(const FString& Parameters)
{
    auto* Bank = LoadObject<UInvocationRitualModels>(nullptr,
        TEXT("/Game/Abyssarium/Ritual/DA_RitualModels.DA_RitualModels"));
    if (!TestNotNull(TEXT("Imported watch bank"), Bank)) return false;
    TArray<FString> Errors;
    bool bSuccess = Bank->ValidateBindings(Errors);
    for (const auto& Error : Errors) AddError(Error);
    return bSuccess;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FInvocationWatchPerformances,
    "Abyssarium.Content.Performances", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FInvocationWatchPerformances::RunTest(const FString& Parameters)
{
    auto* Bank = LoadObject<UInvocationRitualModels>(nullptr,
        TEXT("/Game/Abyssarium/Ritual/DA_RitualModels.DA_RitualModels"));
    if (!TestNotNull(TEXT("Watch model bank"), Bank)) return false;
    TArray<FString> Errors;
    if (!Bank->ValidatePerformances(Errors))
    {
        for (const auto& Error : Errors) AddError(Error);
        return false;
    }
    UWorld* World = UWorld::CreateWorld(EWorldType::Game, false);
    if (!TestNotNull(TEXT("Transient test world"), World)) return false;
    ON_SCOPE_EXIT { World->DestroyWorld(false); };
    auto* Altar = World->SpawnActor<AInvocationAltar>();
    if (!TestNotNull(TEXT("Altar"), Altar)) return false;
    auto* Presenter = Altar->Manifestation.Get();
    Presenter->ModelBank = Bank;
    Presenter->Volume = 0.f;
    for (const TCHAR* Id : {TEXT("INF-3"), TEXT("INF-4"), TEXT("SPE-1")})
    {
        auto* Resident = World->SpawnActor<AInvocationCreature>(FVector(400, 0, 100), FRotator::ZeroRotator);
        if (!TestNotNull(TEXT("Resident"), Resident) || !Resident->InitializeCreature(Id, 42)) return false;
        UStaticMeshComponent* Body = CastChecked<UStaticMeshComponent>(Resident->GetRootComponent());
        auto* Performer = Resident->FindComponentByClass<USkeletalMeshComponent>();
        if (!TestNotNull(TEXT("Articulated visual"), Performer)) return false;
        const FVector Scale = Body->GetRelativeScale3D();
        Presenter->bMotion = true;
        Resident->BeginManifestation(Presenter);
        TestTrue(TEXT("Registered visual"), Presenter->IsPresenting(Performer));
        TestTrue(TEXT("No new collision"), Performer->GetCollisionEnabled() == ECollisionEnabled::NoCollision);
        TestEqual(TEXT("First watch"), Resident->CurrentMotion, FName(TEXT("Veille")));
        Resident->CancelManifestation();
        Resident->SimulateCycle(true, true);
        TestEqual(TEXT("Rest"), Resident->CurrentMotion, FName(TEXT("Repos")));
        TestTrue(TEXT("Play"), Resident->InviteToPlay());
        TestFalse(TEXT("No overlapping responses"), Resident->InviteToPlay());
        TestEqual(TEXT("Game"), Resident->CurrentMotion, FName(TEXT("Jeu")));
        Resident->ReceiveCare();
        TestEqual(TEXT("Care"), Resident->CurrentMotion, FName(TEXT("Accueil")));
        Resident->Stress = 60;
        Resident->SimulateCycle(false, false);
        TestEqual(TEXT("Stress interrupts response"), Resident->CurrentMotion, FName(TEXT("Alerte")));
        TestFalse(TEXT("Respects distress"), Resident->InviteToPlay());
        Resident->Energy = 24;
        Resident->SimulateCycle(true, true);
        TestEqual(TEXT("Hunger takes priority"), Resident->CurrentMotion, FName(TEXT("Appel")));
        Presenter->bMotion = false;
        Resident->BeginManifestation(Presenter);
        TestTrue(TEXT("No animation in reduced motion"), Resident->CurrentMotion.IsNone());
        TestFalse(TEXT("Performer hidden"), Performer->IsVisible());
        TestTrue(TEXT("Collision scale preserved"), Body->GetRelativeScale3D().Equals(Scale));
        TestEqual(TEXT("Genome preserved"), Resident->GenomeSeed, 42);
        Resident->CancelManifestation();
        Resident->Destroy();
    }
    return true;
}

#endif
