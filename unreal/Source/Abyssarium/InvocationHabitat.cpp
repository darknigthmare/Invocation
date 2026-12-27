#include "InvocationHabitat.h"
#include "InvocationCreature.h"
#include "InvocationInventory.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
AInvocationHabitat::AInvocationHabitat() {
 Base=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Base"));
 RootComponent=Base;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 if(Cube.Succeeded()) Base->SetStaticMesh(Cube.Object);
 Base->SetRelativeScale3D(FVector(1.5,1.5,.15));
 Base->SetCollisionProfileName(TEXT("BlockAll"));
}
void AInvocationHabitat::Interact_Implementation(AActor* InstigatorActor) { if(IsValid(InstigatorActor)) OpenHabitat(InstigatorActor); }
bool AInvocationHabitat::Admit(AInvocationCreature* Creature) {
 if(!Powered||Breach||IsValid(Occupant)||!IsValid(Creature)||Creature->Rig!=AllowedRig||Creature->GetAttachParentActor()) return false;
 if(!Creature->SetActorLocation(GetActorLocation()+FVector(0,0,100),false)) return false;
 if(!Creature->AttachToActor(this,FAttachmentTransformRules::KeepWorldTransform)) return false;
 Occupant=Creature; Outage=0;
 Creature->CancelManifestation();
 return true;
}
void AInvocationHabitat::AdvanceCycle() {
 if(!IsValid(Occupant)) return;
 Occupant->SimulateCycle(Powered,Suitable);
 Outage=Powered?0:Outage+1;
 if(Outage>=3) {
  Occupant->DetachFromActor(FDetachmentTransformRules::KeepWorldTransform);
  Occupant=nullptr; Breach=true;
 }
}
void AInvocationHabitat::Care() { if(IsValid(Occupant)) Occupant->ReceiveCare(); }
bool AInvocationHabitat::Harvest(AActor* Recipient) {
 if(!IsValid(Occupant)||!IsValid(Recipient)||Occupant->Products<=0||!Powered) return false;
 auto* Inventory=Recipient->FindComponentByClass<UInvocationInventory>();
 const FString Id=AllowedRig==EInvocationRig::Biped?TEXT("POU-004"):AllowedRig==EInvocationRig::Quadruped?TEXT("ORG-002"):TEXT("LIQ-002");
 if(!Inventory||!Inventory->Add(Id,1)) return false;
 --Occupant->Products; return true;
}
