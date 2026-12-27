#include "InvocationCreature.h"
#include "InvocationManifestationComponent.h"
#include "InvocationRitualModels.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
AInvocationCreature::AInvocationCreature() {
 // Keep the original placeholder as the collision body. Only its non-colliding child animates.
 Body=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Placeholder"));
 RootComponent=Body;
 Body->SetMobility(EComponentMobility::Movable);
 Body->SetCollisionProfileName(TEXT("BlockAllDynamic"));
 Body->SetHiddenInGame(true);
 Body->SetCastShadow(false);
 Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Visual"));
 Mesh->SetupAttachment(Body);
 Mesh->SetMobility(EComponentMobility::Movable);
 Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 Mesh->SetGenerateOverlapEvents(false);
 Mesh->SetCanEverAffectNavigation(false);
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 if(Sphere.Succeeded()) {
  Body->SetStaticMesh(Sphere.Object);
  Mesh->SetStaticMesh(Sphere.Object);
 }
}
bool AInvocationCreature::InitializeCreature(const FString& Id,int32 Seed) {
 if(Id==TEXT("INF-3")) { Rig=EInvocationRig::Biped; LimbCount=4; }
 else if(Id==TEXT("INF-4")) { Rig=EInvocationRig::Quadruped; LimbCount=4; }
 else if(Id==TEXT("SPE-1")) { Rig=EInvocationRig::Floating; LimbCount=0; }
 else return false;
 ArchetypeId=Id; GenomeSeed=Seed;
 FRandomStream Random(Seed);
 EyeCount=Rig==EInvocationRig::Floating?Random.RandRange(0,2):2*Random.RandRange(1,3);
 SizeFactor=Random.RandRange(3,6)*.25f;
 const FVector Shape=Rig==EInvocationRig::Biped?FVector(.55,.55,1.2):Rig==EInvocationRig::Quadruped?FVector(1.2,.65,.55):FVector(.7,.7,.7);
 Body->SetRelativeScale3D(Shape*SizeFactor);
 return true;
}

void AInvocationCreature::BeginManifestation(UInvocationManifestationComponent* Presentation) {
 if(!IsValid(Presentation)) return;
 CancelManifestation();
 ActivePresentation=Presentation;
 const FName Id(*ArchetypeId);
 if(IsValid(Presentation->ModelBank)) {
  UStaticMesh* Model=Presentation->ModelBank->Models.FindRef(Id).Get();
  if(IsValid(Model) && Model->GetBounds().BoxExtent.Z>0) {
   // The placeholder body has a non-uniform scale. Fit the static pose to
   // its actual height without stretching limbs or changing collision.
   const double Scale=Body->Bounds.BoxExtent.Z / Model->GetBounds().BoxExtent.Z;
   Mesh->SetStaticMesh(Model);
   Mesh->SetAbsolute(false,false,true);
   Mesh->SetRelativeRotation(FRotator(0,Presentation->ModelBank->ModelYaw,0));
   Mesh->SetRelativeScale3D(FVector(Scale));
  }
 }
 Presentation->PlayManifestation(Mesh,UInvocationRitualLibrary::ManifestationSignature(ArchetypeId),Id);
}
void AInvocationCreature::CancelManifestation() {
 // An older resident may leave after the altar has already presented a newer one.
 if(ActivePresentation.IsValid() && ActivePresentation->IsPresenting(Mesh)) {
  ActivePresentation->CancelManifestation();
 }
 ActivePresentation.Reset();
}
void AInvocationCreature::EndPlay(const EEndPlayReason::Type EndPlayReason) {
 CancelManifestation();
 Super::EndPlay(EndPlayReason);
}
void AInvocationCreature::SimulateCycle(bool Powered,bool Suitable) {
 ++Age;
 Energy=FMath::Max(0,Energy-1);
 Stress=FMath::Clamp(Stress+((!Powered||!Suitable||Energy<25)?3:-1),0,100);
 Behavior=Energy<25?TEXT("seeking_energy"):Stress>=60?TEXT("agitated"):TEXT("resting");
 if(Powered&&Suitable&&Energy>=50&&Stress<40&&Age%10==0) Products=FMath::Min(5,Products+1);
}
void AInvocationCreature::ReceiveCare() {
 Energy=FMath::Min(100,Energy+10);
 Stress=FMath::Max(0,Stress-10);
 Trust=FMath::Min(100,Trust+2);
}
