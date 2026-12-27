#include "InvocationManifestationComponent.h"
#include "InvocationManifestationWidget.h"
#include "InvocationRitualModels.h"
#include "InvocationSealComponent.h"
#include "Materials/MaterialInterface.h"
#include "Components/AudioComponent.h"
#include "Components/MeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CoreDelegates.h"
#include "NiagaraComponent.h"
#include "NiagaraFunctionLibrary.h"
#include "NiagaraSystem.h"
#include "Sound/SoundBase.h"

USoundBase* UInvocationManifestationAudioBank::FindCue(FName Signature, int32 Phase) const
{
    static const TCHAR* Phases[] = {
        TEXT("anticipation"), TEXT("apparition"), TEXT("stabilisation"), TEXT("residu")
    };
    if (Phase < 0 || Phase >= static_cast<int32>(UE_ARRAY_COUNT(Phases))) return nullptr;
    const FName Key(*FString::Printf(TEXT("SW_Ritual_%s_%s"), *Signature.ToString(), Phases[Phase]));
    return Sounds.FindRef(Key).Get();
}

UInvocationManifestationComponent::UInvocationManifestationComponent()
{
    PrimaryComponentTick.bCanEverTick = true;
    PrimaryComponentTick.bStartWithTickEnabled = false;
    WidgetClass = UInvocationManifestationWidget::StaticClass();

    // Every signature works without external assets. The designer assigns the Niagara system and sounds.
    auto AddStyle = [this](const TCHAR* Name, FLinearColor Color, const TCHAR* A, const TCHAR* B,
                           const TCHAR* C, const TCHAR* D)
    {
        FInvocationManifestationStyle& Entry = Styles.Add(FName(Name));
        Entry.Color = Color;
        for (const TCHAR* Line : {A, B, C, D})
        {
            Entry.Cues.AddDefaulted_GetRef().Caption = FText::FromString(Line);
        }
    };
    AddStyle(TEXT("infernal"), FLinearColor(1.f, .28f, .07f),
        TEXT("Souffle et étincelles"), TEXT("Déferlement de flammes"), TEXT("La pierre résonne"), TEXT("Braises crépitantes"));
    AddStyle(TEXT("spectral"), FLinearColor(.25f, .92f, 1.f),
        TEXT("Un murmure approche"), TEXT("Le voile se déchire"), TEXT("Écho suspendu"), TEXT("Le murmure s’éloigne"));
    AddStyle(TEXT("cosmic"), FLinearColor(.53f, .34f, 1.f),
        TEXT("Bourdonnement grave"), TEXT("Onde profonde"), TEXT("Résonance céleste"), TEXT("L’onde se dissipe"));
    AddStyle(TEXT("organic"), FLinearColor(.42f, 1.f, .35f),
        TEXT("Pulsation sourde"), TEXT("Les fibres craquent"), TEXT("Battements rapprochés"), TEXT("Un dernier souffle"));
    AddStyle(TEXT("mechanical"), FLinearColor(1.f, .73f, .15f),
        TEXT("Cliquetis croissant"), TEXT("Décharge électrique"), TEXT("Verrous engagés"), TEXT("Extinction du relais"));
    AddStyle(TEXT("kawaii"), FLinearColor(1.f, .34f, .72f),
        TEXT("Scintillement"), TEXT("Éclats de cristal"), TEXT("Tintement clair"), TEXT("Dernière étincelle"));
    AddStyle(TEXT("chibi"), FLinearColor(.18f, 1.f, .72f),
        TEXT("Petit appel"), TEXT("Trois rebonds"), TEXT("Pépiement"), TEXT("Deux petits bonds"));
    AddStyle(TEXT("joke"), FLinearColor(1.f, .55f, .12f),
        TEXT("Sifflement"), TEXT("Chute et choc"), TEXT("Ressort qui vibre"), TEXT("Dernier choc"));
}

bool UInvocationManifestationComponent::IsPresenting(const UMeshComponent* Visual) const
{
    return Playback.IsPlaying() && Target.Get() == Visual;
}

bool UInvocationManifestationComponent::PlayManifestation(UMeshComponent* Visual, FName Signature, FName Archetype)
{
    UWorld* World = GetWorld();
    if (!IsRegistered() || !World || World->GetNetMode() == NM_DedicatedServer ||
        !IsValid(Visual) || !Visual->IsRegistered() || Visual->GetWorld() != World ||
        !IsValid(Visual->GetOwner()) || Visual->GetOwner()->GetRootComponent() == Visual ||
        !Visual->GetAttachParent() || Visual->GetCollisionEnabled() != ECollisionEnabled::NoCollision ||
        Visual->Mobility != EComponentMobility::Movable || !Styles.Contains(Signature))
    {
        return false;
    }

    CancelManifestation();
    Target = Visual;
    OriginalScale = Visual->GetRelativeScale3D();
    CurrentSignature = Signature;
    Style = Styles.FindChecked(Signature);
    const int32 Species = UInvocationRitualModels::Species(Archetype);
    const bool bWatchGraph = Species && IsValid(ModelBank) && IsValid(ModelBank->Particles);
    if (bWatchGraph) Style.Particles = ModelBank->Particles;
    StartedAt = World->GetTimeSeconds();
    const auto First = Playback.Start(bSoftFlashes, bMotion);
    FCoreDelegates::ApplicationWillDeactivateDelegate.AddUObject(this, &UInvocationManifestationComponent::CancelManifestation);

    if (bMotion && PeakIntensity > 0.f)
    {
        Light = NewObject<UPointLightComponent>(GetOwner());
        Light->SetMobility(EComponentMobility::Movable);
        Light->SetCastShadows(false);
        Light->SetLightColor(Style.Color);
        Light->SetAttenuationRadius(340.f);
        Light->SetIntensity(0.f);
        Light->RegisterComponent();
    }
    if (bMotion && IsValid(Style.Particles))
    {
        Effect = UNiagaraFunctionLibrary::SpawnSystemAtLocation(World, Style.Particles,
            Visual->GetComponentLocation(), Visual->GetComponentRotation(), FVector::OneVector, false, false);
        if (IsValid(Effect))
        {
            if (bWatchGraph) Effect->SetVariableInt(TEXT("User.Species"), Species);
            Effect->SetVariableLinearColor(TEXT("User.Tint"), Style.Color);
            Effect->SetVariableFloat(TEXT("User.FlashGain"), bSoftFlashes ? .26f : 1.f);
        }
    }
    if (bMotion && Species && !IsValid(Effect))
    {
        Inlay = NewObject<UInvocationSealComponent>(GetOwner());
        Inlay->Configure(Species, IsValid(ModelBank) ? ModelBank->Enamel.Get() : nullptr);
        Inlay->RegisterComponent();
    }
    APlayerController* Player = World->GetFirstPlayerController();
    if (WidgetClass && IsValid(Player) && Player->IsLocalPlayerController())
    {
        Widget = CreateWidget<UInvocationManifestationWidget>(Player, WidgetClass);
        if (Widget)
        {
            Widget->SetVisibility(ESlateVisibility::HitTestInvisible);
            Widget->AddToPlayerScreen();
        }
    }

    SetComponentTickEnabled(true);
    Apply(First);
    return true;
}

void UInvocationManifestationComponent::TickComponent(float DeltaTime, ELevelTick TickType,
                                                       FActorComponentTickFunction* TickFunction)
{
    Super::TickComponent(DeltaTime, TickType, TickFunction);
    if (!Playback.IsPlaying()) return;
    if (!Target.IsValid() || !Target->IsRegistered() || !GetWorld())
    {
        CancelManifestation();
        return;
    }
    Apply(Playback.Advance(GetWorld()->GetTimeSeconds() - StartedAt));
}

void UInvocationManifestationComponent::Apply(const Abyssarium::Ritual::Update& Update)
{
    UMeshComponent* Visual = Target.Get();
    if (Update.Finished || !Visual)
    {
        CancelManifestation();
        return;
    }

    CurrentFrame = FInvocationRitualFrame::FromSample(Update.Value);
    const FVector Origin = Visual->GetComponentLocation();
    Visual->SetRelativeScale3D(OriginalScale * CurrentFrame.VisualScale);
    if (IsValid(Light))
    {
        Light->SetWorldLocation(Origin + FVector(0, 0, 80));
        Light->SetIntensity(FMath::Max(PeakIntensity, 0.f) * static_cast<float>(CurrentFrame.LightFactor));
    }
    if (IsValid(Effect))
    {
        Effect->SetWorldLocation(Origin);
        Effect->SetVariableInt(TEXT("User.Phase"), CurrentFrame.Phase);
        Effect->SetVariableFloat(TEXT("User.PhaseProgress"), static_cast<float>(CurrentFrame.PhaseProgress));
        Effect->SetVariableFloat(TEXT("User.RitualAge"), static_cast<float>(CurrentFrame.NormalizedAge));
        Effect->SetVariableFloat(TEXT("User.LightFactor"), static_cast<float>(CurrentFrame.LightFactor));
        Effect->SetVariableFloat(TEXT("User.VisualScale"), static_cast<float>(CurrentFrame.VisualScale));
        if (Update.Entered && CurrentFrame.Phase == 0) Effect->Activate(true);
    }
    if (IsValid(Inlay))
    {
        const FQuat Orientation = Visual->GetComponentQuat();
        Inlay->SetWorldLocationAndRotation(Origin, Orientation);
        FVector View = Origin;
        FRotator Rotation;
        if (APlayerController* Player = GetWorld()->GetFirstPlayerController())
        {
            Player->GetPlayerViewPoint(View, Rotation);
        }
        Inlay->Present(static_cast<float>(CurrentFrame.NormalizedAge),
            static_cast<float>(CurrentFrame.Phase + CurrentFrame.PhaseProgress), bSoftFlashes,
            Orientation.UnrotateVector(View - Origin));
    }
    if (!Update.Entered) return;
    StopVoice();
    const FInvocationPhaseCue* Cue = Style.Cues.IsValidIndex(CurrentFrame.Phase)
        ? &Style.Cues[CurrentFrame.Phase] : nullptr;
    USoundBase* Sound = Cue ? Cue->Sound.Get() : nullptr;
    if (!IsValid(Sound) && IsValid(AudioBank)) Sound = AudioBank->FindCue(CurrentSignature, CurrentFrame.Phase);
    if (IsValid(Sound) && Volume > 0.f)
    {
        Voice = UGameplayStatics::SpawnSoundAtLocation(this, Sound, Origin,
            FRotator::ZeroRotator, FMath::Clamp(Volume, 0.f, 1.f));
    }
    if (IsValid(Widget))
    {
        Widget->Present(CurrentSignature, CurrentFrame, Cue && bCaptions ? Cue->Caption : FText::GetEmpty());
    }
}

void UInvocationManifestationComponent::StopVoice()
{
    if (IsValid(Voice)) Voice->Stop();
    Voice = nullptr;
}

void UInvocationManifestationComponent::CancelManifestation()
{
    Playback.Cancel();
    SetComponentTickEnabled(false);
    FCoreDelegates::ApplicationWillDeactivateDelegate.RemoveAll(this);
    if (Target.IsValid()) Target->SetRelativeScale3D(OriginalScale);
    Target.Reset();
    CurrentFrame = FInvocationRitualFrame();
    StopVoice();
    if (IsValid(Effect))
    {
        Effect->DeactivateImmediate();
        Effect->DestroyComponent();
    }
    Effect = nullptr;
    if (IsValid(Inlay)) Inlay->DestroyComponent();
    Inlay = nullptr;
    if (IsValid(Light)) Light->DestroyComponent();
    Light = nullptr;
    if (IsValid(Widget)) Widget->RemoveFromParent();
    Widget = nullptr;
}

void UInvocationManifestationComponent::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
    CancelManifestation();
    Super::EndPlay(EndPlayReason);
}

void UInvocationManifestationComponent::OnUnregister()
{
    CancelManifestation();
    Super::OnUnregister();
}
