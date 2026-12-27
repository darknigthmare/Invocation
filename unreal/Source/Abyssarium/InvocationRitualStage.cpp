#include "InvocationRitualStage.h"
#include "InvocationManifestationComponent.h"
#include "InvocationRitualModels.h"
#include "Camera/CameraComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

AInvocationRitualStage::AInvocationRitualStage()
{
    RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Stage"));
    Visual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Visual"));
    Visual->SetupAttachment(RootComponent);
    Visual->SetMobility(EComponentMobility::Movable);
    Visual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Visual->SetGenerateOverlapEvents(false);
    Visual->SetCanEverAffectNavigation(false);
    Manifestation = CreateDefaultSubobject<UInvocationManifestationComponent>(TEXT("Manifestation"));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("ReferenceCamera"));
    Camera->SetupAttachment(RootComponent);
    Camera->SetRelativeLocation(FVector(800, 0, 0));
    Camera->SetRelativeRotation(FRotator(0, 180, 0));
    Camera->SetAspectRatio(16.f / 9.f);
    Camera->SetConstraintAspectRatio(true);
    Camera->SetFieldOfView(2.f * FMath::RadiansToDegrees(
        FMath::Atan(FMath::Tan(FMath::DegreesToRadians(20.f)) * 16.f / 9.f)));
}

bool AInvocationRitualStage::LoadPose(FName Id)
{
    UInvocationRitualModels* Bank = Manifestation->ModelBank;
    UStaticMesh* Mesh = IsValid(Bank) ? Bank->Models.FindRef(Id).Get() : nullptr;
    if (!UInvocationRitualModels::Species(Id) || !IsValid(Mesh))
    {
        UE_LOG(LogTemp, Warning, TEXT("Maillage de contrôle indisponible pour %s."), *Id.ToString());
        return false;
    }
    Visual->SetStaticMesh(Mesh);
    Visual->SetRelativeRotation(FRotator(0, Bank->ModelYaw, 0));
    Visual->SetRelativeScale3D(FVector::OneVector);
    return true;
}

void AInvocationRitualStage::PreviewPose()
{
    StopRitual();
    if (!LoadPose(Archetype)) return;
    const auto Frame = UInvocationRitualLibrary::SampleManifestation(
        ReviewSeconds, Manifestation->bSoftFlashes, Manifestation->bMotion);
    Visual->SetRelativeScale3D(FVector(Frame.VisualScale));
}

void AInvocationRitualStage::PlayRitual()
{
    UWorld* World = GetWorld();
    if (!World || !World->IsGameWorld() || World->GetNetMode() == NM_DedicatedServer) return;
    StopRitual();
    if (!LoadPose(Archetype)) return;
    const FName Signature = UInvocationRitualLibrary::ManifestationSignature(Archetype.ToString().ToUpper());
    if (!Manifestation->PlayManifestation(Visual, Signature, Archetype)) return;
    APlayerController* Player = World->GetFirstPlayerController();
    if (IsValid(Player) && Player->IsLocalPlayerController() && Player->GetViewTarget() != this)
    {
        PreviousView = Player->GetViewTarget();
        Player->SetViewTarget(this);
    }
}

void AInvocationRitualStage::StopRitual()
{
    Manifestation->CancelManifestation();
    Visual->SetRelativeScale3D(FVector::OneVector);
    if (PreviousView.IsValid() && GetWorld())
    {
        APlayerController* Player = GetWorld()->GetFirstPlayerController();
        if (IsValid(Player) && Player->GetViewTarget() == this) Player->SetViewTarget(PreviousView.Get());
    }
    PreviousView.Reset();
}

void AInvocationRitualStage::CheckBindings()
{
    if (!IsValid(Manifestation->ModelBank))
    {
        UE_LOG(LogTemp, Warning, TEXT("Affecter la banque des modèles sur le composant Manifestation."));
        return;
    }
    Manifestation->ModelBank->CheckBindings();
}

void AInvocationRitualStage::ExportMeasurements()
{
    if (!GetWorld() || GetWorld()->IsGameWorld()) return;
    const auto PriorTransform = Visual->GetRelativeTransform();
    UStaticMesh* PriorMesh = Visual->GetStaticMesh();
    FString Csv = TEXT("id,seconds,phase,progress,age,light,scale,width_cm,height_cm,depth_cm,distance_cm,hfov,aspect\n");
    bool bComplete = true;
    for (const FName Id : {FName(TEXT("INF-3")), FName(TEXT("INF-4")), FName(TEXT("SPE-1"))})
    {
        if (!LoadPose(Id))
        {
            bComplete = false;
            break;
        }
        for (double Time : {.18, .93, 1.91, 2.82})
        {
            const auto Frame = UInvocationRitualLibrary::SampleManifestation(Time, false, true);
            Visual->SetRelativeScale3D(FVector(Frame.VisualScale));
            const FVector Size = 2.0 * Visual->Bounds.BoxExtent;
            Csv += FString::Printf(TEXT("%s,%.2f,%d,%.9f,%.9f,%.9f,%.9f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n"),
                *Id.ToString().ToUpper(), Time, Frame.Phase, Frame.PhaseProgress, Frame.NormalizedAge,
                Frame.LightFactor, Frame.VisualScale, Size.Y, Size.Z, Size.X,
                FVector::Distance(Camera->GetComponentLocation(), Visual->GetComponentLocation()),
                Camera->FieldOfView, Camera->AspectRatio);
        }
    }
    Visual->SetStaticMesh(PriorMesh);
    Visual->SetRelativeTransform(PriorTransform);
    if (!bComplete) return;
    const FString Path = FPaths::ProjectSavedDir() / TEXT("RitualWatch.csv");
    if (FFileHelper::SaveStringToFile(Csv, *Path, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        UE_LOG(LogTemp, Display, TEXT("Mesures écrites dans %s"), *Path);
    }
    else
    {
        UE_LOG(LogTemp, Error, TEXT("Impossible d’écrire %s"), *Path);
    }
}

void AInvocationRitualStage::BeginPlay()
{
    Super::BeginPlay();
    if (bAutoPlay) PlayRitual();
}

void AInvocationRitualStage::EndPlay(const EEndPlayReason::Type Reason)
{
    StopRitual();
    Super::EndPlay(Reason);
}
