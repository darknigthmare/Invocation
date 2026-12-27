#include "InvocationRitualModels.h"
#include "Engine/StaticMesh.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimSequence.h"
#include "Animation/Skeleton.h"
#include "NiagaraParameterStore.h"
#include "NiagaraSystem.h"
#include "NiagaraTypes.h"

namespace
{
const FName WatchIds[] = { TEXT("INF-3"), TEXT("INF-4"), TEXT("SPE-1") };
}

bool FInvocationPerformance::IsComplete() const
{
    if (!IsValid(Body) || !IsValid(Body->GetSkeleton()) || Body->GetBounds().BoxExtent.Z <= 0 ||
        Body->GetMorphTargets().IsEmpty() || Body->GetMaterials().Num() < 2)
    {
        return false;
    }
    TSet<UAnimSequence*> Seen;
    for (const TCHAR* Name : {TEXT("Veille"), TEXT("Repos"), TEXT("Appel"), TEXT("Accueil"),
                              TEXT("Alerte"), TEXT("Jeu")})
    {
        UAnimSequence* Sequence = Motions.FindRef(FName(Name)).Get();
        if (!IsValid(Sequence) || Sequence->GetSkeleton() != Body->GetSkeleton() ||
            !FMath::IsNearlyEqual(Sequence->GetPlayLength(), 3.6f, .002f) || Seen.Contains(Sequence))
        {
            return false;
        }
        Seen.Add(Sequence);
    }
    return true;
}

bool UInvocationRitualModels::ValidatePerformances(TArray<FString>& Errors) const
{
    Errors.Reset();
    TSet<USkeletalMesh*> Bodies;
    for (const FName Id : WatchIds)
    {
        const FInvocationPerformance* Row = Performances.Find(Id);
        if (!Row || !Row->IsComplete())
        {
            Errors.Add(Id.ToString() + TEXT(" : vérifier squelette, expressions et six animations de 3,6 s."));
        }
        else if (Bodies.Contains(Row->Body.Get()))
        {
            Errors.Add(Id.ToString() + TEXT(" : modèle animé déjà attribué."));
        }
        else
        {
            Bodies.Add(Row->Body.Get());
        }
    }
    return Errors.IsEmpty();
}

int32 UInvocationRitualModels::Species(FName Archetype)
{
    for (int32 Index = 0; Index < static_cast<int32>(UE_ARRAY_COUNT(WatchIds)); ++Index)
    {
        if (Archetype == WatchIds[Index]) return Index + 1;
    }
    return 0;
}

bool UInvocationRitualModels::ValidateBindings(TArray<FString>& Errors) const
{
    Errors.Reset();
    TSet<UStaticMesh*> Seen;
    for (const FName Id : WatchIds)
    {
        UStaticMesh* Mesh = Models.FindRef(Id).Get();
        if (!IsValid(Mesh) || Mesh->GetBounds().BoxExtent.GetMin() <= 0 ||
            Mesh->GetStaticMaterials().Num() < 2)
        {
            Errors.Add(Id.ToString() + TEXT(" : maillage absent, vide ou sans seconde matière."));
        }
        else if (Seen.Contains(Mesh))
        {
            Errors.Add(Id.ToString() + TEXT(" : maillage partagé par deux résidents."));
        }
        else
        {
            Seen.Add(Mesh);
        }
    }
    if (!IsValid(Particles))
    {
        Errors.Add(TEXT("Système Niagara de la Première garde absent."));
        return false;
    }

    const auto& Store = Particles->GetExposedParameters();
    auto Require = [&Store, &Errors](const FNiagaraTypeDefinition& Type, const TCHAR* Key, const TCHAR* Label)
    {
        if (Store.IndexOf(FNiagaraVariable(Type, FName(Key))) == INDEX_NONE)
        {
            Errors.Add(FString::Printf(TEXT("%s absent ou de type incorrect. Type attendu %s."), Key, Label));
        }
    };
    Require(FNiagaraTypeDefinition::GetIntDef(), TEXT("User.Species"), TEXT("Int32"));
    Require(FNiagaraTypeDefinition::GetIntDef(), TEXT("User.Phase"), TEXT("Int32"));
    Require(FNiagaraTypeDefinition::GetColorDef(), TEXT("User.Tint"), TEXT("Linear Color"));
    for (const TCHAR* Key : {TEXT("User.PhaseProgress"), TEXT("User.RitualAge"), TEXT("User.VisualScale"),
                             TEXT("User.LightFactor"), TEXT("User.FlashGain")})
    {
        Require(FNiagaraTypeDefinition::GetFloatDef(), Key, TEXT("Float"));
    }
    return Errors.IsEmpty();
}

void UInvocationRitualModels::CheckBindings() const
{
    TArray<FString> Errors;
    if (ValidateBindings(Errors))
    {
        UE_LOG(LogTemp, Display, TEXT("Première garde : 3 maillages et 8 paramètres Niagara trouvés."));
    }
    for (const FString& Error : Errors)
    {
        UE_LOG(LogTemp, Warning, TEXT("%s"), *Error);
    }
}
