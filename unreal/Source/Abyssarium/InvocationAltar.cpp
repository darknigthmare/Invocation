#include "InvocationAltar.h"
#include "InvocationCreature.h"
#include "InvocationManifestationComponent.h"
#include "InvocationInventory.h"
#include "InvocationCatalogSubsystem.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "UObject/ConstructorHelpers.h"
AInvocationAltar::AInvocationAltar() {
 Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("AltarMesh"));
 RootComponent=Mesh;
 Manifestation=CreateDefaultSubobject<UInvocationManifestationComponent>(TEXT("Manifestation"));
 Inventory=CreateDefaultSubobject<UInvocationInventory>(TEXT("AltarInventory"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 if(Cube.Succeeded()) Mesh->SetStaticMesh(Cube.Object);
 Mesh->SetRelativeScale3D(FVector(1.2f,.8f,.9f));
 Mesh->SetCollisionProfileName(TEXT("BlockAll"));
}
void AInvocationAltar::Interact_Implementation(AActor* InstigatorActor) { if(IsValid(InstigatorActor)) OpenAltar(InstigatorActor); }
bool AInvocationAltar::Invoke(const FString& ArchetypeId,const TArray<FString>& Glyphs,const TMap<FString,int32>& Required,int32 Seed,FInvocationResult& Result) {
 // Only legacy CORE archetypes until pack and genome parity are implemented.
 if(ArchetypeId!=TEXT("INF-3") && ArchetypeId!=TEXT("INF-4") && ArchetypeId!=TEXT("SPE-1")) return false;
 if(Glyphs.Num()!=3 || !Glyphs.Contains(TEXT("origin")) || !Glyphs.Contains(TEXT("form")) || !Glyphs.Contains(TEXT("stability"))) return false;
 auto* GI=GetWorld()?GetWorld()->GetGameInstance():nullptr;
 auto* Catalog=GI?GI->GetSubsystem<UInvocationCatalogSubsystem>():nullptr;
 if(!Catalog || !Catalog->HasId(TEXT("creatures"),ArchetypeId)) return false;
 FActorSpawnParameters Params;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::DontSpawnIfColliding;
 auto* Creature=GetWorld()->SpawnActor<AInvocationCreature>(AInvocationCreature::StaticClass(),GetActorLocation()+GetActorForwardVector()*200.f+FVector(0,0,80),GetActorRotation(),Params);
 if(!Creature) return false;
 if(!Creature->InitializeCreature(ArchetypeId,Seed) || !Inventory->Consume(Required)) {
  Creature->Destroy(); return false;
 }
 Result.ArchetypeId=ArchetypeId;
 Result.Seed=Seed;
 Result.Version=1;
 // Effects never participate in validation, stock consumption or creature creation.
 Creature->BeginManifestation(Manifestation);
 InvocationCompleted(Result);
 return true;
}
